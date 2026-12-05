export interface SnapshotSubcategoryValue {
  subcat_id: string;
  subcat_value: number;
  category_id?: string;
}

export interface SnapshotAnswer {
  answer_id: string;
  answer_text: string;
  answer_url?: string | null;
  is_true: boolean;
  values: SnapshotSubcategoryValue[];
}

export interface SnapshotQuestion {
  question_id: string;
  type_id: string;
  is_scored: boolean;
  question_text: string;
  question_url?: string | null;
  answers: SnapshotAnswer[];
}

export interface QuestionSnapshot {
  questions: SnapshotQuestion[];
  subcategory_category_mapping?: Record<string, string>;
}

export interface DiscSubcategoryMapping {
  ekstrovert: string;
  introvert: string;
  task_oriented: string;
  people_oriented: string;
}

export interface EssayPhrase {
  keyword: string;
  weight: number;
}

export interface EssayPhraseRule {
  question_id: string;
  subcat_id: string;
  max_score: number;
  phrases: EssayPhrase[];
}

export interface ScoringConfigSnapshot {
  formula_version: string;
  passing_grade: number;
  disc_subcat_mapping: DiscSubcategoryMapping;
  essay_phrase_rules: EssayPhraseRule[];
}
