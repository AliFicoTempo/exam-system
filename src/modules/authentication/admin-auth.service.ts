import { verifyPassword } from "@/lib/security/password";
import { withTransaction, selectForUpdate } from "@/lib/db/transaction";
import { formatLockoutDuration, getLockoutAction, type AdminLockState } from "./lockout.policy";
import { HttpError } from "@/lib/http";
import { validateUnlockCode } from "@/lib/security/crypto-token";
import { pool } from "@/lib/db/pool";

interface AdminRow extends AdminLockState {
  admin_id: string;
  password_hash: string;
}

export async function authenticateAdmin(
  username: string,
  password: string,
): Promise<{ adminId: string }> {
  const outcome = await withTransaction(async (client) => {
    const result = await selectForUpdate<AdminRow>(
      client,
      `SELECT admin_id, password_hash, failed_attempts, lock_stage,
              locked_until, is_permanently_locked
       FROM db_admin
       WHERE username = $1
       FOR UPDATE`,
      [username],
    );
    const admin = result.rows[0];
    if (!admin) return { kind: "failure" as const, status: 401, message: "Username atau password salah." };

    const now = new Date();
    const passwordMatches = await verifyPassword(admin.password_hash, password);
    const action = getLockoutAction(admin, passwordMatches, now);

    if (action.kind === "locked") {
      if (action.permanent) {
        return {
          kind: "failure" as const,
          status: 423,
          message: "Akun admin terkunci permanen. Gunakan halaman IT Unlock.",
        };
      }
      const retrySeconds = Math.max(
        1,
        Math.ceil(((action.retryAt?.getTime() ?? now.getTime()) - now.getTime()) / 1000),
      );
      return {
        kind: "failure" as const,
        status: 423,
        message: `Akun terkunci. Coba kembali dalam ${formatLockoutDuration(retrySeconds)}.`,
      };
    }

    if (action.kind === "authenticated") {
      await client.query(
        `UPDATE db_admin
         SET failed_attempts = 0, lock_stage = 0, locked_until = NULL
         WHERE admin_id = $1`,
        [admin.admin_id],
      );
      return { kind: "success" as const, adminId: admin.admin_id };
    }

    if (action.lock === "five_minutes") {
      await client.query(
        `UPDATE db_admin
         SET failed_attempts = 0, lock_stage = 1,
             locked_until = NOW() + INTERVAL '5 minutes'
         WHERE admin_id = $1`,
        [admin.admin_id],
      );
      return { kind: "failure" as const, status: 423, message: "Tiga kali gagal. Akun dikunci selama 5 menit." };
    }
    if (action.lock === "ten_minutes") {
      await client.query(
        `UPDATE db_admin
         SET failed_attempts = 0, lock_stage = 2,
             locked_until = NOW() + INTERVAL '10 minutes'
         WHERE admin_id = $1`,
        [admin.admin_id],
      );
      return { kind: "failure" as const, status: 423, message: "Tiga kali gagal. Akun dikunci selama 10 menit." };
    }
    if (action.lock === "permanent") {
      await client.query(
        `UPDATE db_admin
         SET failed_attempts = 0, lock_stage = 3,
             locked_until = NULL, is_permanently_locked = TRUE
         WHERE admin_id = $1`,
        [admin.admin_id],
      );
      return {
        kind: "failure" as const,
        status: 423,
        message: "Akun terkunci permanen. Gunakan halaman IT Unlock.",
      };
    }

    await client.query(
      `UPDATE db_admin SET failed_attempts = failed_attempts + 1 WHERE admin_id = $1`,
      [admin.admin_id],
    );
    return { kind: "failure" as const, status: 401, message: "Username atau password salah." };
  });

  if (outcome.kind === "failure") {
    throw new HttpError(outcome.message, outcome.status);
  }
  return { adminId: outcome.adminId };
}

export async function unlockAdminAccount(code: string): Promise<void> {
  if (!validateUnlockCode(code)) {
    throw new HttpError("Kode UNLOCK tidak valid.", 401);
  }

  const result = await pool.query(
    `UPDATE db_admin
     SET failed_attempts = 0, lock_stage = 0,
         locked_until = NULL, is_permanently_locked = FALSE
     WHERE admin_slot = 1
     RETURNING admin_id`,
  );
  if (result.rowCount !== 1) {
    throw new HttpError("Akun admin belum tersedia.", 404);
  }
}
