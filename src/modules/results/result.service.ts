import { pool } from "@/lib/db/pool";
import { HttpError } from "@/lib/http";
import { privatePdfExists } from "@/lib/tigris/client";

interface ResultRow {
  result_id: string;
  participant_id: string;
  participant_name: string;
  attempt_number: number;
  final_score: string | null;
  status_result: "LULUS" | "GAGAL" | null;
  ai_analysis: Record<string, unknown> | null;
  ai_analysis_status: string;
  pdf_storage_key: string | null;
  completed_at: Date | null;
}

export async function getParticipantResult(
  attemptId: string,
  participantId: string,
) {
  const result = await pool.query<ResultRow>(
    `SELECT r.result_id, pt.participant_id, p.full_name AS participant_name,
            pt.attempt_number, r.final_score, r.status_result, r.ai_analysis,
            r.ai_analysis_status, r.pdf_storage_key, pt.completed_at
     FROM db_results r
     JOIN db_participant_test pt ON pt.attempt_id = r.attempt_id
     JOIN db_participants p ON p.participant_id = pt.participant_id
     WHERE pt.attempt_id = $1 AND pt.participant_id = $2
       AND r.scoring_status = 'COMPLETED'`,
    [attemptId, participantId],
  );
  const row = result.rows[0];
  if (!row) throw new HttpError("Hasil ujian belum tersedia.", 404);

  const [categories, subcategories, disc] = await Promise.all([
    pool.query<{ category_id: string; category_name: string; score: string }>(
      `SELECT a.category_id, c.category_name, a.score_point AS score
       FROM db_analizes a
       JOIN db_category c ON c.category_id = a.category_id
       WHERE a.result_id = $1 AND a.category_id IS NOT NULL
       ORDER BY c.category_name`,
      [row.result_id],
    ),
    pool.query<{ subcat_id: string; subcat_name: string; score: string }>(
      `SELECT a.subcat_id, s.subcat_name, a.score_point AS score
       FROM db_analizes a
       JOIN db_subcat s ON s.subcat_id = a.subcat_id
       WHERE a.result_id = $1 AND a.subcat_id IS NOT NULL
       ORDER BY s.subcat_name`,
      [row.result_id],
    ),
    pool.query<{
      d_percent: string;
      i_percent: string;
      s_percent: string;
      c_percent: string;
    }>(
      `SELECT d_percent, i_percent, s_percent, c_percent
       FROM db_disc WHERE result_id = $1`,
      [row.result_id],
    ),
  ]);
  const profile = disc.rows[0];
  const pdfAvailable = await privatePdfExists(row.pdf_storage_key);

  return {
    resultId: row.result_id,
    participant: {
      participantId: row.participant_id,
      fullName: row.participant_name,
    },
    attemptNumber: row.attempt_number,
    completedAt: row.completed_at,
    finalScore: row.final_score === null ? null : Number(row.final_score),
    statusResult: row.status_result,
    aiAnalysis: row.ai_analysis,
    aiAnalysisStatus: row.ai_analysis_status,
    pdfAvailable,
    categories: categories.rows.map((item) => ({
      categoryId: item.category_id,
      name: item.category_name,
      score: Number(item.score),
    })),
    subcategories: subcategories.rows.map((item) => ({
      subcategoryId: item.subcat_id,
      name: item.subcat_name,
      score: Number(item.score),
    })),
    disc: profile
      ? {
          dPercent: Number(profile.d_percent),
          iPercent: Number(profile.i_percent),
          sPercent: Number(profile.s_percent),
          cPercent: Number(profile.c_percent),
        }
      : null,
  };
}

export async function getAdminAttemptDetails(attemptId: string) {
  const attemptResult = await pool.query<{
    participant_id: string;
    full_name: string;
    nik: string;
    phone: string;
    email: string;
    attempt_id: string;
    attempt_number: number;
    attempt_status: string;
    started_at: Date;
    completed_at: Date | null;
    result_id: string | null;
    scoring_status: string | null;
    final_score: string | null;
    status_result: string | null;
    pdf_storage_key: string | null;
    ai_analysis_status: string | null;
  }>(
    `SELECT p.participant_id, p.full_name, p.nik, p.phone, p.email,
            pt.attempt_id, pt.attempt_number, pt.attempt_status,
            pt.started_at, pt.completed_at, r.result_id, r.scoring_status,
            r.final_score, r.status_result, r.pdf_storage_key,
            r.ai_analysis_status
     FROM db_participant_test pt
     JOIN db_participants p ON p.participant_id = pt.participant_id
     LEFT JOIN db_results r ON r.attempt_id = pt.attempt_id
     WHERE pt.attempt_id = $1`,
    [attemptId],
  );
  const attempt = attemptResult.rows[0];
  if (!attempt) throw new HttpError("Percobaan tidak ditemukan.", 404);

  const result =
    attempt.result_id && attempt.scoring_status === "COMPLETED"
      ? await getParticipantResult(attemptId, attempt.participant_id)
      : null;
  const pdfAvailable = await privatePdfExists(attempt.pdf_storage_key);

  return { attempt: { ...attempt, pdf_available: pdfAvailable }, result };
}
