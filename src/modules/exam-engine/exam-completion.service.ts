import { after } from "next/server";
import { withTransaction } from "@/lib/db/transaction";
import { HttpError } from "@/lib/http";
import { processReportPipeline } from "@/modules/reports/report-pipeline.worker";
import { calculateScores } from "@/modules/scoring-engine/scoring.orchestrator";
import type { ParticipantAnswer } from "@/types/scoring.types";
import type {
  QuestionSnapshot,
  ScoringConfigSnapshot,
} from "@/types/snapshot.types";

interface AttemptRow {
  participant_id: string;
  attempt_status: string;
  is_expired: boolean;
  question_snapshot: QuestionSnapshot;
  scoring_config_snapshot: ScoringConfigSnapshot;
}

interface CompletionResult {
  attemptStatus: "COMPLETED" | "EXPIRED";
  resultId: string;
}

export async function finishAttempt(
  attemptId: string,
  participantId: string,
): Promise<{ attemptStatus: "COMPLETED" | "EXPIRED"; resultId: string }> {
  const completion = await withTransaction<CompletionResult>(async (client) => {
    const locked = await client.query<AttemptRow>(
      `SELECT participant_id, attempt_status, NOW() >= deadline_at AS is_expired,
              question_snapshot, scoring_config_snapshot
       FROM db_participant_test
       WHERE attempt_id = $1
       FOR UPDATE`,
      [attemptId],
    );
    const attempt = locked.rows[0];
    if (!attempt || attempt.participant_id !== participantId) {
      throw new HttpError("Attempt tidak ditemukan.", 404);
    }

    const priorResult = await client.query<{
      result_id: string;
      scoring_status: string;
    }>(
      `SELECT result_id, scoring_status FROM db_results WHERE attempt_id = $1`,
      [attemptId],
    );
    if (priorResult.rows[0]?.scoring_status === "COMPLETED") {
      return {
        attemptStatus: attempt.attempt_status === "EXPIRED" ? "EXPIRED" : "COMPLETED",
        resultId: priorResult.rows[0].result_id,
      };
    }
    if (
      attempt.attempt_status !== "IN_PROGRESS" &&
      attempt.attempt_status !== "EXPIRED" &&
      attempt.attempt_status !== "COMPLETED"
    ) {
      throw new HttpError("Ujian tidak sedang berlangsung.", 409);
    }

    if (attempt.attempt_status === "IN_PROGRESS") {
      const questionIds = attempt.question_snapshot.questions.map(
        (question) => question.question_id,
      );
      const answers = await client.query<{ question_id: string }>(
        `SELECT question_id FROM db_participants_answer
         WHERE attempt_id = $1 AND question_id = ANY($2::varchar[])`,
        [attemptId, questionIds],
      );
      if (!attempt.is_expired && answers.rows.length !== questionIds.length) {
        throw new HttpError("Semua soal harus dijawab sebelum ujian diakhiri.", 409);
      }
    }

    const attemptStatus =
      attempt.attempt_status === "EXPIRED"
        ? "EXPIRED"
        : attempt.attempt_status === "COMPLETED"
          ? "COMPLETED"
          : attempt.is_expired
            ? "EXPIRED"
            : "COMPLETED";
    if (attempt.attempt_status === "IN_PROGRESS") {
      await client.query(
        `UPDATE db_participant_test
         SET attempt_status = $1, completed_at = NOW()
         WHERE attempt_id = $2`,
        [attemptStatus, attemptId],
      );
    }

    const answerRows = await client.query<ParticipantAnswer>(
      `SELECT question_id, answer_id, essay_answer
       FROM db_participants_answer
       WHERE attempt_id = $1`,
      [attemptId],
    );
    const scores = calculateScores({
      questionSnapshot: attempt.question_snapshot,
      scoringConfigSnapshot: attempt.scoring_config_snapshot,
      answers: answerRows.rows,
    });

    const resultId = priorResult.rows[0]?.result_id;
    const result = resultId
      ? { rows: [{ result_id: resultId }] }
      : await client.query<{ result_id: string }>(
          `INSERT INTO db_results (attempt_id)
           VALUES ($1)
           RETURNING result_id`,
          [attemptId],
        );
    const savedResultId = result.rows[0].result_id;

    await client.query(`DELETE FROM db_analizes WHERE result_id = $1`, [savedResultId]);
    await client.query(`DELETE FROM db_disc WHERE result_id = $1`, [savedResultId]);
    for (const score of scores.subcategoryScores) {
      await client.query(
        `INSERT INTO db_analizes (result_id, subcat_id, score_point)
         VALUES ($1, $2, $3)`,
        [savedResultId, score.subcatId, score.score],
      );
    }
    for (const score of scores.categoryScores) {
      await client.query(
        `INSERT INTO db_analizes (result_id, category_id, score_point)
         VALUES ($1, $2, $3)`,
        [savedResultId, score.categoryId, score.score],
      );
    }
    if (scores.disc) {
      await client.query(
        `INSERT INTO db_disc
           (result_id, d_percent, i_percent, s_percent, c_percent)
         VALUES ($1, $2, $3, $4, $5)`,
        [
          savedResultId,
          scores.disc.dPercent,
          scores.disc.iPercent,
          scores.disc.sPercent,
          scores.disc.cPercent,
        ],
      );
    }
    await client.query(
      `UPDATE db_results
       SET final_score = $1, status_result = $2, scoring_status = 'COMPLETED'
       WHERE result_id = $3`,
      [scores.finalScore, scores.statusResult, savedResultId],
    );

    return { attemptStatus, resultId: savedResultId };
  });

  after(async () => {
    try {
      await processReportPipeline(completion.resultId);
    } catch (error) {
      console.error("Report pipeline failed after scoring completed.", error);
    }
  });

  return {
    attemptStatus: completion.attemptStatus,
    resultId: completion.resultId,
  };
}
