import type { PoolClient } from "pg";
import { withTransaction } from "@/lib/db/transaction";
import { HttpError } from "@/lib/http";
import { sha256 } from "@/lib/security/crypto-token";
import { participantSchema } from "@/lib/validators/participant.schema";
import { buildQuestionSnapshot } from "./snapshot.builder";

export interface StartedAttempt {
  attemptId: string;
  participantId: string;
  attemptNumber: number;
}

async function createAttempt(
  client: PoolClient,
  participantId: string,
  attemptNumber: number,
  previousAttemptId: string | null,
  remedialAuthorizationId: string | null,
): Promise<StartedAttempt> {
  const snapshot = await buildQuestionSnapshot(client);
  const created = await client.query<{ attempt_id: string }>(
    `INSERT INTO db_participant_test (
       participant_id, previous_attempt_id, remedial_authorization_id,
       attempt_number, deadline_at, global_duration_seconds,
       question_duration_seconds, violation_penalty_seconds,
       formula_version, scoring_config_snapshot, question_snapshot, snapshot_hash
     )
     VALUES (
       $1, $2, $3, $4,
       NOW() + ($5 * INTERVAL '1 second'),
       $5, $6, $7, $8, $9::jsonb, $10::jsonb, $11
     )
     RETURNING attempt_id`,
    [
      participantId,
      previousAttemptId,
      remedialAuthorizationId,
      attemptNumber,
      snapshot.globalDurationSeconds,
      snapshot.questionDurationSeconds,
      snapshot.violationPenaltySeconds,
      snapshot.formulaVersion,
      JSON.stringify(snapshot.scoringConfigSnapshot),
      JSON.stringify(snapshot.questionSnapshot),
      snapshot.snapshotHash,
    ],
  );
  return { attemptId: created.rows[0].attempt_id, participantId, attemptNumber };
}

export async function startInitialAttempt(input: unknown): Promise<StartedAttempt> {
  const participant = participantSchema.parse(input);
  if (typeof input !== "object" || input === null || !("instructionsAccepted" in input) ||
      input.instructionsAccepted !== true) {
    throw new HttpError("Instruksi ujian harus disetujui sebelum mulai.", 400);
  }

  try {
    return await withTransaction(async (client) => {
      const area = await client.query(
        `SELECT area_id FROM db_area WHERE area_id = $1`,
        [participant.nik.slice(0, 6)],
      );
      if (area.rowCount !== 1) {
        throw new HttpError("Enam digit awal NIK tidak terdaftar pada data wilayah.", 400);
      }

      const email = participant.email.trim().toLowerCase();
      const inserted = await client.query<{ participant_id: string }>(
        `INSERT INTO db_participants (
           full_name, nik, birth_place, full_address, phone, email, date_of_birth
         )
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         RETURNING participant_id`,
        [
          participant.full_name,
          participant.nik,
          participant.birth_place,
          participant.full_address,
          participant.phone,
          email,
          participant.date_of_birth,
        ],
      );
      const participantId = inserted.rows[0].participant_id;
      await client.query(
        `INSERT INTO db_exam_claims (participant_id) VALUES ($1)`,
        [participantId],
      );

      const attempt = await createAttempt(client, participantId, 1, null, null);
      await client.query(
        `UPDATE db_exam_claims SET initial_attempt_id = $1 WHERE participant_id = $2`,
        [attempt.attemptId, participantId],
      );
      return attempt;
    });
  } catch (error) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      (error.code === "23505" || error.code === "23503")
    ) {
      throw new HttpError(
        `Data peserta sudah terdaftar. Hubungi admin: ${process.env.ADMIN_WHATSAPP_URL ?? ""}`,
        409,
      );
    }
    throw error;
  }
}

export async function startRemedialAttempt(
  authorizationId: string,
  participantId: string,
): Promise<StartedAttempt> {
  return withTransaction(async (client) => {
    const authorization = await client.query<{
      authorization_id: string;
      participant_id: string;
      previous_attempt_id: string;
      authorization_status: string;
      expires_at: Date;
      is_expired: boolean;
    }>(
      `SELECT authorization_id, participant_id, previous_attempt_id,
              authorization_status, expires_at, NOW() >= expires_at AS is_expired
       FROM db_remedial_authorizations
       WHERE authorization_id = $1
       FOR UPDATE`,
      [authorizationId],
    );
    const auth = authorization.rows[0];
    if (
      !auth ||
      auth.participant_id !== participantId ||
      auth.authorization_status !== "AUTHORIZED" ||
      auth.is_expired
    ) {
      throw new HttpError("Link remidi tidak valid, sudah dipakai, atau kedaluwarsa.", 410);
    }

    await client.query(
      `SELECT participant_id FROM db_participants WHERE participant_id = $1 FOR UPDATE`,
      [participantId],
    );

    const previous = await client.query(
      `SELECT pt.attempt_id
       FROM db_participant_test pt
       JOIN db_results r ON r.attempt_id = pt.attempt_id
       WHERE pt.attempt_id = $1
         AND pt.participant_id = $2
         AND r.status_result = $3
         AND NOT EXISTS (
           SELECT 1 FROM db_participant_test newer
           WHERE newer.participant_id = pt.participant_id
             AND newer.attempt_number > pt.attempt_number
         )
       FOR UPDATE OF pt`,
      [auth.previous_attempt_id, participantId, "GAGAL"],
    );
    if (previous.rowCount !== 1) {
      throw new HttpError("Hasil ujian sebelumnya tidak memenuhi syarat remidi.", 409);
    }

    const numberResult = await client.query<{ next_attempt: number }>(
      `SELECT COALESCE(MAX(attempt_number), 0) + 1 AS next_attempt
       FROM db_participant_test
       WHERE participant_id = $1`,
      [participantId],
    );
    const attempt = await createAttempt(
      client,
      participantId,
      Number(numberResult.rows[0].next_attempt),
      auth.previous_attempt_id,
      authorizationId,
    );
    await client.query(
      `UPDATE db_remedial_authorizations
       SET authorization_status = $1, consumed_attempt_id = $2, consumed_at = NOW()
       WHERE authorization_id = $3`,
      ["CONSUMED", attempt.attemptId, authorizationId],
    );
    return attempt;
  });
}

export function computeSnapshotHash(value: string): string {
  return sha256(value);
}
