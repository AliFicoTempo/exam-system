import type {
  ParticipantAnswer,
  SubcategoryPointTotals,
} from "@/types/scoring.types";
import type {
  QuestionSnapshot,
  SnapshotQuestion,
} from "@/types/snapshot.types";

function findAnswer(
  question: SnapshotQuestion,
  answerId: string | null | undefined,
) {
  return answerId
    ? question.answers.find((answer) => answer.answer_id === answerId)
    : undefined;
}

export function calculateFinalScore(
  questionSnapshot: QuestionSnapshot,
  participantAnswers: readonly ParticipantAnswer[],
): number {
  const answersByQuestion = new Map(
    participantAnswers.map((answer) => [answer.question_id, answer]),
  );
  const scoredQuestions = questionSnapshot.questions.filter(
    (question) => question.is_scored,
  );
  if (scoredQuestions.length === 0) return 0;

  const correctCount = scoredQuestions.reduce((count, question) => {
    const participantAnswer = answersByQuestion.get(question.question_id);
    const selected = findAnswer(question, participantAnswer?.answer_id);
    return count + (selected?.is_true ? 1 : 0);
  }, 0);

  return Math.round((correctCount / scoredQuestions.length + Number.EPSILON) * 10000) / 100;
}

export function calculateScoredSubcategoryTotals(
  questionSnapshot: QuestionSnapshot,
  participantAnswers: readonly ParticipantAnswer[],
): SubcategoryPointTotals {
  const totals: SubcategoryPointTotals = {};
  const answersByQuestion = new Map(
    participantAnswers.map((answer) => [answer.question_id, answer]),
  );

  for (const question of questionSnapshot.questions) {
    if (!question.is_scored) continue;

    const participantAnswer = answersByQuestion.get(question.question_id);
    const selected = findAnswer(question, participantAnswer?.answer_id);
    for (const option of question.answers) {
      if (!option.is_true) continue;

      for (const value of option.values) {
        const total = (totals[value.subcat_id] ??= { earned: 0, possible: 0 });
        total.possible += value.subcat_value;
        if (selected?.answer_id === option.answer_id) {
          total.earned += value.subcat_value;
        }
      }
    }
  }

  return totals;
}
