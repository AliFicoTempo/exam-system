import { pool } from "@/lib/db/pool";
import { withTransaction } from "@/lib/db/transaction";
import { HttpError } from "@/lib/http";
import { questionSchema, type QuestionInput } from "@/lib/validators/question.schema";
import { validateMediaUrl } from "@/lib/cloudinary/client";

export async function listQuestions(): Promise<unknown[]> {
  const result = await pool.query(
    `SELECT q.question_id, q.type_id, qt.type_name, q.question_text, q.question_url,
            q.is_scored, q.content_status, q.published_at, q.created_at,
            COALESCE(
              jsonb_agg(
                jsonb_build_object(
                  'answer_id', a.answer_id,
                  'answer_text', a.answer_text,
                  'answer_url', a.answer_url,
                  'is_true', a.is_true,
                  'values', COALESCE(av.value_items, '[]'::jsonb)
                ) ORDER BY a.answer_id
              ) FILTER (WHERE a.answer_id IS NOT NULL),
              '[]'::jsonb
            ) AS answers
     FROM db_question q
     JOIN db_question_type qt ON qt.type_id = q.type_id
     LEFT JOIN db_answer a ON a.question_id = q.question_id
     LEFT JOIN LATERAL (
       SELECT jsonb_agg(
         jsonb_build_object('subcat_id', v.subcat_id, 'subcat_value', v.subcat_value)
         ORDER BY v.subcat_id
       ) AS value_items
       FROM db_answer_value v
       WHERE v.answer_id = a.answer_id
     ) av ON TRUE
     GROUP BY q.question_id, qt.type_name
     ORDER BY q.created_at DESC, q.question_id`,
  );
  return result.rows;
}

export async function getQuestion(questionId: string): Promise<unknown> {
  const result = await pool.query(
    `SELECT q.question_id, q.type_id, q.question_text, q.question_url,
            q.is_scored, q.content_status, q.published_at,
            COALESCE(
              jsonb_agg(
                jsonb_build_object(
                  'answer_id', a.answer_id, 'answer_text', a.answer_text,
                  'answer_url', a.answer_url, 'is_true', a.is_true,
                  'values', COALESCE(av.value_items, '[]'::jsonb)
                ) ORDER BY a.answer_id
              ) FILTER (WHERE a.answer_id IS NOT NULL),
              '[]'::jsonb
            ) AS answers
     FROM db_question q
     LEFT JOIN db_answer a ON a.question_id = q.question_id
     LEFT JOIN LATERAL (
       SELECT jsonb_agg(
         jsonb_build_object('subcat_id', v.subcat_id, 'subcat_value', v.subcat_value)
         ORDER BY v.subcat_id
       ) AS value_items
       FROM db_answer_value v
       WHERE v.answer_id = a.answer_id
     ) av ON TRUE
     WHERE q.question_id = $1
     GROUP BY q.question_id`,
    [questionId],
  );
  if (result.rowCount !== 1) throw new HttpError("Soal tidak ditemukan.", 404);
  return result.rows[0];
}

async function replaceQuestion(input: QuestionInput, update: boolean): Promise<void> {
  await withTransaction(async (client) => {
    if (update) {
      const current = await client.query(
        `SELECT question_id FROM db_question WHERE question_id = $1 FOR UPDATE`,
        [input.question_id],
      );
      if (current.rowCount !== 1) throw new HttpError("Soal tidak ditemukan.", 404);
      await client.query(
        `UPDATE db_question
         SET type_id = $1, question_text = $2, question_url = $3, is_scored = $4
         WHERE question_id = $5`,
        [input.type_id, input.question_text, input.question_url ?? null, input.is_scored, input.question_id],
      );
      const currentAnswers = await client.query<{ answer_id: string }>(
        `SELECT answer_id FROM db_answer WHERE question_id = $1`,
        [input.question_id],
      );
      const submittedAnswerIds = new Set(input.answers.map((answer) => answer.answer_id));
      for (const currentAnswer of currentAnswers.rows) {
        if (!submittedAnswerIds.has(currentAnswer.answer_id)) {
          await client.query(
            `DELETE FROM db_answer WHERE answer_id = $1 AND question_id = $2`,
            [currentAnswer.answer_id, input.question_id],
          );
        }
      }
    } else {
      await client.query(
        `INSERT INTO db_question (question_id, type_id, question_text, question_url, is_scored)
         VALUES ($1, $2, $3, $4, $5)`,
        [input.question_id, input.type_id, input.question_text, input.question_url ?? null, input.is_scored],
      );
    }

    for (const answer of input.answers) {
      const existingAnswer = await client.query<{ question_id: string }>(
        `SELECT question_id FROM db_answer WHERE answer_id = $1`,
        [answer.answer_id],
      );
      if (existingAnswer.rowCount && existingAnswer.rows[0].question_id !== input.question_id) {
        throw new HttpError("answer_id sudah dipakai oleh soal lain.", 409);
      }
      if (existingAnswer.rowCount) {
        await client.query(
          `UPDATE db_answer
           SET answer_text = $1, answer_url = $2, is_true = $3
           WHERE answer_id = $4 AND question_id = $5`,
          [answer.answer_text, answer.answer_url ?? null, answer.is_true, answer.answer_id, input.question_id],
        );
        await client.query(
          `DELETE FROM db_answer_value WHERE answer_id = $1`,
          [answer.answer_id],
        );
      } else {
        await client.query(
          `INSERT INTO db_answer (answer_id, question_id, answer_text, answer_url, is_true)
           VALUES ($1, $2, $3, $4, $5)`,
          [answer.answer_id, input.question_id, answer.answer_text, answer.answer_url ?? null, answer.is_true],
        );
      }
      for (const value of answer.values) {
        await client.query(
          `INSERT INTO db_answer_value (answer_id, subcat_id, subcat_value)
           VALUES ($1, $2, $3)`,
          [answer.answer_id, value.subcat_id, value.subcat_value],
        );
      }
    }
  });
}

export async function createQuestion(input: unknown): Promise<void> {
  const question = questionSchema.parse(input);
  question.question_url = validateMediaUrl(question.question_url);
  for (const answer of question.answers) {
    answer.answer_url = validateMediaUrl(answer.answer_url);
  }
  await replaceQuestion(question, false);
}

export async function updateQuestion(input: unknown): Promise<void> {
  const question = questionSchema.parse(input);
  question.question_url = validateMediaUrl(question.question_url);
  for (const answer of question.answers) {
    answer.answer_url = validateMediaUrl(answer.answer_url);
  }
  await replaceQuestion(question, true);
}

export async function setQuestionStatus(
  questionId: string,
  status: "PUBLISHED" | "ARCHIVED",
): Promise<void> {
  const result = await pool.query(
    `UPDATE db_question
     SET content_status = $1,
        published_at = CASE WHEN $3 = 'PUBLISHED' THEN COALESCE(published_at, NOW()) ELSE published_at END
     WHERE question_id = $2
     RETURNING question_id`,
    [status, questionId, status],
  );
  if (result.rowCount !== 1) throw new HttpError("Soal tidak ditemukan.", 404);
}

export async function previewQuestion(questionId: string): Promise<unknown> {
  return getQuestion(questionId);
}

export function parseQuestion(input: unknown): QuestionInput {
  return questionSchema.parse(input);
}
