import { pool } from "@/lib/db/pool";
import { withTransaction } from "@/lib/db/transaction";
import { HttpError } from "@/lib/http";
import { getQuestionDeadline } from "@/modules/exam-engine/timer.service";

interface SnapshotAnswer {
  answer_id: string;
  answer_text: string;
  answer_url: string | null;
  is_true: boolean;
}

interface SnapshotQuestion {
  question_id: string;
  type_id: string;
  question_text: string;
  question_url: string | null;
  answers: SnapshotAnswer[];
}

interface AttemptRow {
  participant_id: string;
  attempt_status: string;
  deadline_at: Date;
  started_at: Date;
  question_duration_seconds: number;
  is_expired: boolean;
  question_snapshot: { questions: SnapshotQuestion[] };
}

export async function submitAnswer(
  attemptId: string,
  participantId: string,
  questionIndex: number,
  answer: { answerId?: string; essayAnswer?: string; skip?: boolean },
): Promise<{ nextQuestionIndex: number | null }> {
  if (!Number.isSafeInteger(questionIndex) || questionIndex < 0) {
    throw new HttpError("Indeks soal tidak valid.", 400);
  }
  const outcome = await withTransaction(async (client) => {
    const attemptResult = await client.query<AttemptRow>(
      `SELECT participant_id, attempt_status, deadline_at, started_at,
              question_duration_seconds,
              NOW() >= deadline_at AS is_expired, question_snapshot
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
        `UPDATE db_participant_test SET attempt_status = $1, completed_at = NOW()
         WHERE attempt_id = $2`,
        ["EXPIRED", attemptId],
      );
      return { expired: true as const };
    }

    const questions = attempt.question_snapshot.questions;
    const question = questions[questionIndex];
    if (!question) throw new HttpError("Indeks soal di luar rentang.", 400);

    const existing = await client.query<{ question_id: string }>(
      `SELECT question_id FROM db_participants_answer
       WHERE attempt_id = $1 AND question_id = $2`,
      [attemptId, question.question_id],
    );
    if (existing.rowCount) throw new HttpError("Jawaban soal ini sudah dikunci.", 409);

    const earlierQuestions = questions.slice(0, questionIndex).map((item) => item.question_id);
    if (earlierQuestions.length) {
      const priorAnswers = await client.query<{ question_id: string }>(
        `SELECT question_id
         FROM db_participants_answer
         WHERE attempt_id = $1 AND question_id = ANY($2::varchar[])`,
        [attemptId, earlierQuestions],
      );
      if (priorAnswers.rowCount !== earlierQuestions.length) {
        throw new HttpError("Soal harus dijawab sesuai urutan.", 409);
      }
    }

    const questionStartedAt =
      questionIndex === 0
        ? attempt.started_at
        : await (async () => {
            const previousAnswer = await client.query<{ answered_at: Date }>(
              `SELECT answered_at
               FROM db_participants_answer
               WHERE attempt_id = $1 AND question_id = $2`,
              [attemptId, questions[questionIndex - 1].question_id],
            );
            if (!previousAnswer.rows[0]) {
              throw new HttpError("Soal harus dijawab sesuai urutan.", 409);
            }
            return previousAnswer.rows[0].answered_at;
          })();
    const effectiveQuestionDeadline = getQuestionDeadline(
      new Date(questionStartedAt),
      attempt.question_duration_seconds,
      new Date(attempt.deadline_at),
    );
    const timerState = await client.query<{ timed_out: boolean }>(
      `SELECT $1::timestamptz <= NOW() AS timed_out`,
      [effectiveQuestionDeadline],
    );
    const questionTimedOut = timerState.rows[0].timed_out;
    if (answer.skip && !questionTimedOut) {
      throw new HttpError("Soal hanya dapat dilewati setelah waktunya habis.", 409);
    }
    if (!answer.skip && questionTimedOut) {
      throw new HttpError("Waktu soal habis; soal dilewati otomatis.", 410);
    }

    let answerId: string | null = null;
    let essayAnswer: string | null = null;
    let isTrue: boolean | null = null;
    if (answer.skip) {
      answerId = null;
      essayAnswer = null;
    } else if (["QT002", "ESSAY"].includes(question.type_id.toUpperCase())) {
      essayAnswer = answer.essayAnswer?.trim() ?? "";
      if (!essayAnswer) throw new HttpError("Jawaban esai tidak boleh kosong.", 400);
    } else {
      if (!answer.answerId) throw new HttpError("Pilih jawaban sebelum melanjutkan.", 400);
      const selected = question.answers.find((item) => item.answer_id === answer.answerId);
      if (!selected) throw new HttpError("Pilihan jawaban tidak sesuai snapshot soal.", 400);
      answerId = selected.answer_id;
      isTrue = selected.is_true;
    }

    await client.query(
      `INSERT INTO db_participants_answer
         (attempt_id, question_id, answer_id, essay_answer, is_true, is_skipped)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [attemptId, question.question_id, answerId, essayAnswer, isTrue, answer.skip ?? false],
    );
    const nextQuestionIndex = questionIndex + 1 < questions.length ? questionIndex + 1 : null;
    return { expired: false as const, nextQuestionIndex };
  });
  if (outcome.expired) throw new HttpError("Waktu ujian telah habis.", 410);
  return { nextQuestionIndex: outcome.nextQuestionIndex };
}

export async function getAttemptState(
  attemptId: string,
  participantId: string,
): Promise<unknown> {
  const result = await pool.query<{
    participant_id: string;
    attempt_status: string;
    started_at: Date;
    deadline_at: Date;
    question_duration_seconds: number;
    server_time: Date;
    question_snapshot: { questions: SnapshotQuestion[] };
    answered: Array<{ question_id: string; answered_at: string }> | null;
  }>(
    `SELECT pt.participant_id, pt.attempt_status, pt.started_at, pt.deadline_at,
            pt.question_duration_seconds, NOW() AS server_time,
            pt.question_snapshot,
            COALESCE(
              jsonb_agg(
                jsonb_build_object(
                  'question_id', a.question_id,
                  'answered_at', a.answered_at
                ) ORDER BY q.ordinality
              ) FILTER (WHERE a.question_id IS NOT NULL),
              '[]'::jsonb
            ) AS answered
     FROM db_participant_test pt
     LEFT JOIN LATERAL jsonb_array_elements(pt.question_snapshot->'questions')
       WITH ORDINALITY AS q(question, ordinality) ON TRUE
     LEFT JOIN db_participants_answer a
       ON a.attempt_id = pt.attempt_id
      AND a.question_id = q.question->>'question_id'
     WHERE pt.attempt_id = $1
     GROUP BY pt.attempt_id`,
    [attemptId],
  );
  const attempt = result.rows[0];
  if (!attempt || attempt.participant_id !== participantId) {
    throw new HttpError("Attempt tidak ditemukan.", 404);
  }
  const answers = attempt.answered ?? [];
  const answeredIds = new Set(answers.map((answer) => answer.question_id));
  const questions = attempt.question_snapshot.questions;
  const nextIndex = questions.findIndex((question) => !answeredIds.has(question.question_id));
  const nextQuestion = nextIndex < 0 ? null : questions[nextIndex];
  const previousAnswerAt =
    nextIndex <= 0
      ? attempt.started_at
      : answers.find(
          (answer) => answer.question_id === questions[nextIndex - 1].question_id,
        )?.answered_at;
  const questionDeadlineAt = nextQuestion
    ? getQuestionDeadline(
        new Date(previousAnswerAt ?? attempt.started_at),
        attempt.question_duration_seconds,
        new Date(attempt.deadline_at),
      )
    : null;
  const isExpired =
    attempt.attempt_status === "IN_PROGRESS" &&
    new Date(attempt.deadline_at).getTime() <= new Date(attempt.server_time).getTime();
  return {
    attemptStatus: isExpired ? "EXPIRED" : attempt.attempt_status,
    serverTime: attempt.server_time,
    deadlineAt: attempt.deadline_at,
    currentQuestionIndex: nextIndex < 0 ? null : nextIndex,
    questionDeadlineAt,
    question: nextQuestion
      ? {
          question_id: nextQuestion.question_id,
          type_id: nextQuestion.type_id,
          question_text: nextQuestion.question_text,
          question_url: nextQuestion.question_url,
          answers: nextQuestion.answers.map(({ answer_id, answer_text, answer_url }) => ({
            answer_id,
            answer_text,
            answer_url,
          })),
        }
      : null,
    totalQuestions: questions.length,
  };
}
