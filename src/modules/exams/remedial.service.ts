import { pool } from "@/lib/db/pool";
import { HttpError } from "@/lib/http";
import {
  assertRemedialTokenConfiguration,
  signRemedialToken,
  verifyRemedialToken,
} from "@/lib/security/crypto-token";
import { withTransaction } from "@/lib/db/transaction";
import { startRemedialAttempt } from "./exam-start.service";

export async function authorizeRemedial(
  previousAttemptId: string,
  adminId: string,
  reason: string,
): Promise<{ authorizationId: string; token: string; expiresAt: Date }> {
  const cleanReason = reason.trim();
  if (!cleanReason) throw new HttpError("Alasan remidi wajib diisi.", 400);
  assertRemedialTokenConfiguration();

  const authorization = await withTransaction(async (client) => {
    const previous = await client.query<{ participant_id: string }>(
      `SELECT pt.participant_id
       FROM db_participant_test pt
       JOIN db_results r ON r.attempt_id = pt.attempt_id
       WHERE pt.attempt_id = $1 AND r.status_result = $2
         AND NOT EXISTS (
           SELECT 1 FROM db_participant_test newer
           WHERE newer.participant_id = pt.participant_id
             AND newer.attempt_number > pt.attempt_number
         )
       FOR UPDATE OF pt`,
      [previousAttemptId, "GAGAL"],
    );
    if (previous.rowCount !== 1) {
      throw new HttpError("Remidi hanya dapat diterbitkan untuk hasil GAGAL.", 409);
    }

    const inserted = await client.query<{
      authorization_id: string;
      expires_at: Date;
    }>(
      `INSERT INTO db_remedial_authorizations (
         participant_id, previous_attempt_id, authorized_by, reason, expires_at
       )
       VALUES ($1, $2, $3, $4, NOW() + INTERVAL '7 days')
       RETURNING authorization_id, expires_at`,
      [previous.rows[0].participant_id, previousAttemptId, adminId, cleanReason],
    );
    return inserted.rows[0];
  });

  return {
    authorizationId: authorization.authorization_id,
    token: signRemedialToken(authorization.authorization_id, authorization.expires_at),
    expiresAt: authorization.expires_at,
  };
}

export async function getRemedialLink(token: string): Promise<{
  participant: {
    participant_id: string;
    full_name: string;
    nik: string;
    birth_place: string;
    date_of_birth: string;
    full_address: string;
    phone: string;
    email: string;
  };
  authorizationId: string;
}> {
  const verified = verifyRemedialToken(token);
  if (!verified) throw new HttpError("Link remidi tidak valid atau kedaluwarsa.", 410);

  const result = await pool.query(
    `SELECT p.participant_id, p.full_name, p.nik, p.birth_place,
            p.date_of_birth, p.full_address, p.phone, p.email
     FROM db_remedial_authorizations ra
     JOIN db_participants p ON p.participant_id = ra.participant_id
     JOIN db_participant_test pt ON pt.attempt_id = ra.previous_attempt_id
     JOIN db_results r ON r.attempt_id = pt.attempt_id
     WHERE ra.authorization_id = $1
       AND ra.authorization_status = $2
       AND ra.expires_at > NOW()
       AND FLOOR(EXTRACT(EPOCH FROM ra.expires_at) * 1000) = $3
       AND r.status_result = $4
       AND NOT EXISTS (
         SELECT 1 FROM db_participant_test newer
         WHERE newer.participant_id = pt.participant_id
           AND newer.attempt_number > pt.attempt_number
       )`,
    [verified.authorizationId, "AUTHORIZED", verified.expiresAt, "GAGAL"],
  );
  if (result.rowCount !== 1) {
    throw new HttpError("Link remidi sudah digunakan, kedaluwarsa, atau tidak memenuhi syarat.", 410);
  }
  return { participant: result.rows[0], authorizationId: verified.authorizationId };
}

export async function consumeRemedialLink(token: string): Promise<{
  attemptId: string;
  participantId: string;
  attemptNumber: number;
}> {
  const verified = verifyRemedialToken(token);
  if (!verified) throw new HttpError("Link remidi tidak valid atau kedaluwarsa.", 410);
  const authorization = await pool.query<{ participant_id: string }>(
    `SELECT participant_id
     FROM db_remedial_authorizations
     WHERE authorization_id = $1
       AND authorization_status = $2
       AND expires_at > NOW()
       AND FLOOR(EXTRACT(EPOCH FROM expires_at) * 1000) = $3`,
    [verified.authorizationId, "AUTHORIZED", verified.expiresAt],
  );
  if (authorization.rowCount !== 1) {
    throw new HttpError("Link remidi sudah digunakan atau kedaluwarsa.", 410);
  }
  return startRemedialAttempt(verified.authorizationId, authorization.rows[0].participant_id);
}
