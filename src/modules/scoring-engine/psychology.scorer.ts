import type {
  ParticipantAnswer,
  SubcategoryPointTotals,
} from "@/types/scoring.types";
import type {
  QuestionSnapshot,
  ScoringConfigSnapshot,
  SnapshotQuestion,
} from "@/types/snapshot.types";

function isEssay(question: SnapshotQuestion): boolean {
  return ["QT002", "ESSAY"].includes(question.type_id.toUpperCase());
}

function normalizeText(text: string): string {
  return text.toLowerCase().trim().replace(/\s+/g, " ");
}

export function calculateUnscoredSubcategoryTotals(
  questionSnapshot: QuestionSnapshot,
  scoringConfigSnapshot: ScoringConfigSnapshot,
  participantAnswers: readonly ParticipantAnswer[],
): SubcategoryPointTotals {
  const totals: SubcategoryPointTotals = {};
  const answersByQuestion = new Map(
    participantAnswers.map((answer) => [answer.question_id, answer]),
  );
  const questionsById = new Map(
    questionSnapshot.questions.map((question) => [question.question_id, question]),
  );

  for (const question of questionSnapshot.questions) {
    if (question.is_scored || isEssay(question)) continue;

    const subcategoryMaxima = new Map<string, number>();
    for (const option of question.answers) {
      for (const value of option.values) {
        subcategoryMaxima.set(
          value.subcat_id,
          Math.max(subcategoryMaxima.get(value.subcat_id) ?? 0, value.subcat_value),
        );
      }
    }

    const participantAnswer = answersByQuestion.get(question.question_id);
    const selected = participantAnswer?.answer_id
      ? question.answers.find(
          (option) => option.answer_id === participantAnswer.answer_id,
        )
      : undefined;
    const selectedValues = new Map(
      selected?.values.map((value) => [value.subcat_id, value.subcat_value]) ?? [],
    );

    for (const [subcategoryId, possible] of subcategoryMaxima) {
      if (possible <= 0) continue;
      const total = (totals[subcategoryId] ??= { earned: 0, possible: 0 });
      total.possible += possible;
      total.earned += selectedValues.get(subcategoryId) ?? 0;
    }
  }

  for (const rule of scoringConfigSnapshot.essay_phrase_rules) {
    const question = questionsById.get(rule.question_id);
    if (!question || !isEssay(question)) continue;

    const maxScore = Math.max(0, rule.max_score);
    const total = (totals[rule.subcat_id] ??= { earned: 0, possible: 0 });
    total.possible += maxScore;

    const essayText = normalizeText(
      answersByQuestion.get(rule.question_id)?.essay_answer ?? "",
    );
    const phraseScore = rule.phrases.reduce((score, phrase) => {
      const keyword = normalizeText(phrase.keyword);
      return keyword && essayText.includes(keyword)
        ? score + Math.max(0, phrase.weight)
        : score;
    }, 0);
    total.earned += Math.min(maxScore, phraseScore);
  }

  return totals;
}
