import { withTransaction } from "@/lib/db/transaction";
import { HttpError } from "@/lib/http";
import { z } from "zod";

const violationInput = z.object({
  client_event_id: z.string().uuid(),
  violation_type: z.string().trim().min(1).max(40),
  occurred_at_client: z.string().datetime().nullable().optional(),
  metadata: z.record(z.string(), z.unknown()).default({}),
});

export async function recordViolation(
  attemptId: string,
  participantId: string,
  input: unknown,
): Promise<{ recorded: boolean; deadlineAt: Date }> {
  const data = violationInput.parse(input);
  const outcome = await withTransaction(async (client) => {
    const attemptResult = await client.query<{
      participant_id: string;
      attempt_status: string;
      deadline_at: Date;
      is_expired: boolean;
      violation_penalty_seconds: number;
    }>(
      `SELECT participant_id, attempt_status, deadline_at,
              NOW() >= deadline_at AS is_expired, violation_penalty_seconds
       FROM db_participant_test
       WHERE attempt_id = $1
       FOR UPDATE`,
      [attemptId],
    );
    const attempt = attemptResult.rows[0];
    if (!attempt || attempt.participant_id !== participantId) {
      throw new HttpError("Attempt tidak ditemukan.", 404);
    }
    if (attempt.attempt_status !== "IN_PROGRESS") {
      throw new HttpError("Ujian tidak sedang berlangsung.", 409);
    }
    if (attempt.is_expired) {
      await client.query(
        `UPDATE db_participant_test
         SET attempt_status = $1, completed_at = NOW()
         WHERE attempt_id = $2`,
        ["EXPIRED", attemptId],
      );
      return { expired: true as const };
    }

    const inserted = await client.query<{ violation_id: string }>(
      `INSERT INTO db_exam_violations (
         attempt_id, client_event_id, violation_type, penalty_seconds,
         occurred_at_client, metadata
       )
       VALUES ($1, $2, $3, $4, $5, $6::jsonb)
       ON CONFLICT (attempt_id, client_event_id) DO NOTHING
       RETURNING violation_id`,
      [
        attemptId,
        data.client_event_id,
        data.violation_type,
        attempt.violation_penalty_seconds,
        data.occurred_at_client ?? null,
        JSON.stringify(data.metadata),
      ],
    );
    if (inserted.rowCount === 1) {
      await client.query(
        `UPDATE db_participant_test
         SET deadline_at = GREATEST(
           NOW(),
           deadline_at - ($1 * INTERVAL '1 second')
         )
         WHERE attempt_id = $2`,
        [attempt.violation_penalty_seconds, attemptId],
      );
    }
    const deadline = await client.query<{ deadline_at: Date }>(
      `SELECT deadline_at FROM db_participant_test WHERE attempt_id = $1`,
      [attemptId],
    );
    return {
      expired: false as const,
      recorded: inserted.rowCount === 1,
      deadlineAt: deadline.rows[0].deadline_at,
    };
  });
  if (outcome.expired) throw new HttpError("Waktu ujian telah habis.", 410);
  return { recorded: outcome.recorded, deadlineAt: outcome.deadlineAt };
}
