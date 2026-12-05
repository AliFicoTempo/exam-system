import type {
  QuestionSnapshot,
  ScoringConfigSnapshot,
} from "@/types/snapshot.types";

export interface ParticipantAnswer {
  question_id: string;
  answer_id?: string | null;
  essay_answer?: string | null;
  is_true?: boolean | null;
}

export interface SubcategoryPointTotal {
  earned: number;
  possible: number;
}

export type SubcategoryPointTotals = Record<string, SubcategoryPointTotal>;
export type SubcategoryScores = Record<string, number>;
export type CategoryScores = Record<string, number>;

export interface SubcategoryScore {
  subcatId: string;
  score: number;
}

export interface CategoryScore {
  categoryId: string;
  score: number;
}

export interface DiscRawScores {
  d_raw: number;
  i_raw: number;
  s_raw: number;
  c_raw: number;
}

export interface DiscProfile extends DiscRawScores {
  d_percent: number;
  i_percent: number;
  s_percent: number;
  c_percent: number;
}

export interface DiscQuadrantScale {
  disc_left_pct: number;
  disc_right_pct: number;
  disc_top_pct: number;
  disc_bottom_pct: number;
}

export interface DiscPercentages {
  dPercent: number;
  iPercent: number;
  sPercent: number;
  cPercent: number;
}

export interface CalculateScoresInput {
  questionSnapshot: QuestionSnapshot;
  scoringConfigSnapshot: ScoringConfigSnapshot;
  answers: ParticipantAnswer[];
}

export interface ScoreCalculation {
  finalScore: number;
  statusResult: "LULUS" | "GAGAL";
  subcategoryScores: SubcategoryScore[];
  categoryScores: CategoryScore[];
  disc: DiscPercentages | null;
}
