import type {
  DiscProfile,
  DiscQuadrantScale,
  SubcategoryScores,
} from "@/types/scoring.types";
import type { DiscSubcategoryMapping } from "@/types/snapshot.types";

function roundToTwo(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function normalizeDiscProfile(
  subcategoryScores: Readonly<SubcategoryScores>,
  mapping: DiscSubcategoryMapping,
): DiscProfile | null {
  const ekstrovert = subcategoryScores[mapping.ekstrovert] ?? 0;
  const introvert = subcategoryScores[mapping.introvert] ?? 0;
  const taskOriented = subcategoryScores[mapping.task_oriented] ?? 0;
  const peopleOriented = subcategoryScores[mapping.people_oriented] ?? 0;

  const rawScores = {
    d_raw: ekstrovert + taskOriented,
    i_raw: ekstrovert + peopleOriented,
    s_raw: introvert + peopleOriented,
    c_raw: introvert + taskOriented,
  };
  const rawTotal =
    rawScores.d_raw + rawScores.i_raw + rawScores.s_raw + rawScores.c_raw;
  if (rawTotal === 0) return null;

  const percentages = [
    roundToTwo((rawScores.d_raw / rawTotal) * 100),
    roundToTwo((rawScores.i_raw / rawTotal) * 100),
    roundToTwo((rawScores.s_raw / rawTotal) * 100),
    roundToTwo((rawScores.c_raw / rawTotal) * 100),
  ];
  const percentageCents = percentages.map((percentage) =>
    Math.round(percentage * 100),
  );
  const deltaCents = 10_000 - percentageCents.reduce((sum, cents) => sum + cents, 0);

  if (deltaCents !== 0) {
    let largestIndex = 0;
    for (let index = 1; index < percentageCents.length; index += 1) {
      if (percentageCents[index] > percentageCents[largestIndex]) {
        largestIndex = index;
      }
    }
    percentageCents[largestIndex] += deltaCents;
  }

  const [dPercent, iPercent, sPercent, cPercent] = percentageCents.map(
    (cents) => cents / 100,
  );
  return {
    ...rawScores,
    d_percent: dPercent,
    i_percent: iPercent,
    s_percent: sPercent,
    c_percent: cPercent,
  };
}

export function calculateDiscQuadrantScale(
  profile: DiscProfile | null,
): DiscQuadrantScale {
  if (!profile) {
    return {
      disc_left_pct: 0,
      disc_right_pct: 0,
      disc_top_pct: 0,
      disc_bottom_pct: 0,
    };
  }

  const maximum = Math.max(
    profile.d_percent,
    profile.i_percent,
    profile.s_percent,
    profile.c_percent,
  );
  if (maximum === 0) {
    return {
      disc_left_pct: 0,
      disc_right_pct: 0,
      disc_top_pct: 0,
      disc_bottom_pct: 0,
    };
  }

  return {
    disc_left_pct: roundToTwo(
      (Math.max(profile.d_percent, profile.c_percent) / maximum) * 45,
    ),
    disc_right_pct: roundToTwo(
      (Math.max(profile.i_percent, profile.s_percent) / maximum) * 45,
    ),
    disc_top_pct: roundToTwo(
      (Math.max(profile.d_percent, profile.i_percent) / maximum) * 45,
    ),
    disc_bottom_pct: roundToTwo(
      (Math.max(profile.c_percent, profile.s_percent) / maximum) * 45,
    ),
  };
}
