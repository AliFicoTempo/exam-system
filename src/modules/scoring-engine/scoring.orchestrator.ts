import { calculateFinalScore, calculateScoredSubcategoryTotals } from "./competency.scorer";
import { normalizeDiscProfile } from "./disc.normalizer";
import { calculateUnscoredSubcategoryTotals } from "./psychology.scorer";
import type {
  CalculateScoresInput,
  CategoryScore,
  ScoreCalculation,
  SubcategoryPointTotals,
  SubcategoryScore,
} from "@/types/scoring.types";
import type { QuestionSnapshot, SnapshotQuestion } from "@/types/snapshot.types";

function collectSubcategoryIds(
  questions: readonly SnapshotQuestion[],
  essayRules: CalculateScoresInput["scoringConfigSnapshot"]["essay_phrase_rules"],
): string[] {
  const ids = new Set<string>();
  for (const question of questions) {
    for (const answer of question.answers) {
      for (const value of answer.values) ids.add(value.subcat_id);
    }
  }
  for (const rule of essayRules) ids.add(rule.subcat_id);
  return [...ids].sort();
}

function mergePointTotals(
  ...sources: readonly SubcategoryPointTotals[]
): SubcategoryPointTotals {
  const merged: SubcategoryPointTotals = {};
  for (const source of sources) {
    for (const [subcategoryId, points] of Object.entries(source)) {
      const total = (merged[subcategoryId] ??= { earned: 0, possible: 0 });
      total.earned += points.earned;
      total.possible += points.possible;
    }
  }
  return merged;
}

function percentage(earned: number, possible: number): number {
  if (possible <= 0) return 0;
  return Math.round((earned / possible + Number.EPSILON) * 10000) / 100;
}

function collectCategoryMapping(
  questionSnapshot: QuestionSnapshot,
): Record<string, string> {
  const mapping = { ...questionSnapshot.subcategory_category_mapping };
  for (const question of questionSnapshot.questions) {
    for (const answer of question.answers) {
      for (const value of answer.values) {
        if (value.category_id) mapping[value.subcat_id] = value.category_id;
      }
    }
  }
  return mapping;
}

function calculateCategoryScores(
  subcategoryScores: readonly SubcategoryScore[],
  categoryBySubcategory: Readonly<Record<string, string>>,
): CategoryScore[] {
  const categoryTotals = new Map<string, { sum: number; count: number }>();
  for (const subcategory of subcategoryScores) {
    const categoryId = categoryBySubcategory[subcategory.subcatId];
    if (!categoryId) continue;
    const total = categoryTotals.get(categoryId) ?? { sum: 0, count: 0 };
    total.sum += subcategory.score;
    total.count += 1;
    categoryTotals.set(categoryId, total);
  }

  return [...categoryTotals.entries()]
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([categoryId, total]) => ({
      categoryId,
      score:
        Math.round((total.sum / total.count + Number.EPSILON) * 100) / 100,
    }));
}

export function calculateScores(input: CalculateScoresInput): ScoreCalculation {
  const { questionSnapshot, scoringConfigSnapshot, answers } = input;
  const finalScore = calculateFinalScore(questionSnapshot, answers);
  const scoredTotals = calculateScoredSubcategoryTotals(questionSnapshot, answers);
  const unscoredTotals = calculateUnscoredSubcategoryTotals(
    questionSnapshot,
    scoringConfigSnapshot,
    answers,
  );
  const pointTotals = mergePointTotals(scoredTotals, unscoredTotals);

  const subcategoryScores: SubcategoryScore[] = collectSubcategoryIds(
    questionSnapshot.questions,
    scoringConfigSnapshot.essay_phrase_rules,
  ).map((subcategoryId) => {
    const points = pointTotals[subcategoryId] ?? { earned: 0, possible: 0 };
    return {
      subcatId: subcategoryId,
      score: percentage(points.earned, points.possible),
    };
  });
  const subcategoryScoreMap = Object.fromEntries(
    subcategoryScores.map(({ subcatId, score }) => [subcatId, score]),
  );

  const categoryScores = calculateCategoryScores(
    subcategoryScores,
    collectCategoryMapping(questionSnapshot),
  );
  const discProfile = normalizeDiscProfile(
    subcategoryScoreMap,
    scoringConfigSnapshot.disc_subcat_mapping,
  );

  return {
    finalScore,
    statusResult:
      finalScore >= scoringConfigSnapshot.passing_grade ? "LULUS" : "GAGAL",
    subcategoryScores,
    categoryScores,
    disc: discProfile
      ? {
          dPercent: discProfile.d_percent,
          iPercent: discProfile.i_percent,
          sPercent: discProfile.s_percent,
          cPercent: discProfile.c_percent,
        }
      : null,
  };
}
