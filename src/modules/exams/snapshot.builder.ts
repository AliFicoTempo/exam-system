import type { PoolClient } from "pg";
import { z } from "zod";
import { sha256 } from "@/lib/security/crypto-token";
import { HttpError } from "@/lib/http";

interface SnapshotValue {
  subcat_id: string;
  subcat_value: number;
}

interface SnapshotAnswer {
  answer_id: string;
  answer_text: string;
  answer_url: string | null;
  is_true: boolean;
  values: SnapshotValue[];
}

interface SnapshotQuestion {
  question_id: string;
  type_id: string;
  is_scored: boolean;
  question_text: string;
  question_url: string | null;
  answers: SnapshotAnswer[];
}

export interface BuiltSnapshot {
  questionSnapshot: {
    questions: SnapshotQuestion[];
    subcategory_category_mapping: Record<string, string>;
  };
  scoringConfigSnapshot: Record<string, unknown>;
  formulaVersion: string;
  snapshotHash: string;
  globalDurationSeconds: number;
  questionDurationSeconds: number;
  violationPenaltySeconds: number;
}

const essayPhraseRulesSchema = z.array(
  z.object({
    question_id: z.string().min(1),
    subcat_id: z.string().min(1),
    max_score: z.number().finite().nonnegative(),
    phrases: z.array(
      z.object({
        keyword: z.string().trim().min(1),
        weight: z.number().finite().nonnegative(),
      }),
    ),
  }),
);

function configuredPositiveInteger(key: string, defaultValue: number): number {
  const parsed = Number.parseInt(process.env[key] ?? String(defaultValue), 10);
  if (!Number.isSafeInteger(parsed) || parsed <= 0) {
    throw new Error(`${key} must be a positive integer.`);
  }
  return parsed;
}

function configuredNonnegativeInteger(key: string, defaultValue: number): number {
  const parsed = Number.parseInt(process.env[key] ?? String(defaultValue), 10);
  if (!Number.isSafeInteger(parsed) || parsed < 0 || parsed > 2_147_483_647) {
    throw new Error(`${key} must be a nonnegative 32-bit integer.`);
  }
  return parsed;
}

export async function buildQuestionSnapshot(
  client: PoolClient,
): Promise<BuiltSnapshot> {
  const questionResult = await client.query<{
    question_snapshot: { questions: SnapshotQuestion[] };
  }>(
    `SELECT jsonb_build_object(
       'questions',
       COALESCE(
         jsonb_agg(
           jsonb_build_object(
             'question_id', q.question_id,
             'type_id', q.type_id,
             'is_scored', q.is_scored,
             'question_text', q.question_text,
             'question_url', q.question_url,
             'answers',
             COALESCE(
               (
                 SELECT jsonb_agg(
                   jsonb_build_object(
                     'answer_id', a.answer_id,
                     'answer_text', a.answer_text,
                     'answer_url', a.answer_url,
                     'is_true', a.is_true,
                     'values',
                     COALESCE(
                       (
                         SELECT jsonb_agg(
                           jsonb_build_object(
                             'subcat_id', av.subcat_id,
                             'subcat_value', av.subcat_value
                           ) ORDER BY av.subcat_id
                         )
                         FROM db_answer_value av
                         WHERE av.answer_id = a.answer_id
                       ),
                       '[]'::jsonb
                     )
                   ) ORDER BY a.answer_id
                 )
                 FROM db_answer a
                 WHERE a.question_id = q.question_id
               ),
               '[]'::jsonb
             )
           ) ORDER BY q.question_id
         ),
         '[]'::jsonb
       )
     ) AS question_snapshot
     FROM db_question q
     WHERE q.content_status = $1`,
    ["PUBLISHED"],
  );
  const questionSnapshot = questionResult.rows[0].question_snapshot;
  if (questionSnapshot.questions.length === 0) {
    throw new HttpError("Belum ada soal yang dipublikasikan.", 409);
  }
  const unansweredChoice = questionSnapshot.questions.find(
    (question) =>
      question.type_id.toUpperCase() !== "QT002" && question.type_id.toUpperCase() !== "ESSAY" &&
      question.answers.length === 0,
  );
  if (unansweredChoice) {
    throw new HttpError(
      `Soal pilihan "${unansweredChoice.question_id}" belum memiliki jawaban.`,
      409,
    );
  }

  const formulaVersion = "v1.0.0";
  const passingGrade = Number(process.env.EXAM_PASSING_GRADE ?? "75");
  if (!Number.isFinite(passingGrade) || passingGrade < 0 || passingGrade > 100) {
    throw new Error("EXAM_PASSING_GRADE must be between 0 and 100.");
  }
  const essayPhraseRules = essayPhraseRulesSchema.parse(
    JSON.parse(process.env.EXAM_ESSAY_PHRASE_RULES_JSON ?? "[]"),
  );
  const essayQuestionIds = new Set(
    questionSnapshot.questions
      .filter((question) => ["QT002", "ESSAY"].includes(question.type_id.toUpperCase()))
      .map((question) => question.question_id),
  );
  const configuredRules = new Set<string>();
  for (const rule of essayPhraseRules) {
    if (!essayQuestionIds.has(rule.question_id)) {
      throw new Error(
        `Essay scoring rule references a missing or non-essay question: ${rule.question_id}.`,
      );
    }
    const key = `${rule.question_id}:${rule.subcat_id}`;
    if (configuredRules.has(key)) {
      throw new Error(
        `Duplicate essay scoring rule for question ${rule.question_id} and subcategory ${rule.subcat_id}.`,
      );
    }
    configuredRules.add(key);
  }
  const categoryRows = await client.query<{
    subcat_id: string;
    category_id: string;
    subcat_name: string;
  }>(`SELECT subcat_id, category_id, subcat_name FROM db_subcat`);
  const normalizedSubcategories = new Map(
    categoryRows.rows.map((row) => [
      row.subcat_name.trim().toLowerCase().replace(/[^a-z0-9]+/g, "_"),
      row.subcat_id,
    ]),
  );
  const discMapping = {
    ekstrovert: normalizedSubcategories.get("ekstrovert"),
    introvert: normalizedSubcategories.get("introvert"),
    task_oriented: normalizedSubcategories.get("task_oriented"),
    people_oriented: normalizedSubcategories.get("people_oriented"),
  };
  if (Object.values(discMapping).some((id) => !id)) {
    throw new Error(
      "DISC requires the four subcategories: Ekstrovert, Introvert, Task Oriented, and People Oriented.",
    );
  }
  const mapping = {
    ekstrovert: discMapping.ekstrovert!,
    introvert: discMapping.introvert!,
    task_oriented: discMapping.task_oriented!,
    people_oriented: discMapping.people_oriented!,
  };
  const scoringConfigSnapshot = {
    formula_version: formulaVersion,
    passing_grade: passingGrade,
    disc_subcat_mapping: mapping,
    essay_phrase_rules: essayPhraseRules,
  };
  const knownSubcategoryIds = new Set(
    categoryRows.rows.map(({ subcat_id }) => subcat_id),
  );
  for (const rule of scoringConfigSnapshot.essay_phrase_rules) {
    if (!knownSubcategoryIds.has(rule.subcat_id)) {
      throw new Error(
        `Essay scoring rule references an unknown subcategory: ${rule.subcat_id}.`,
      );
    }
  }
  const questionSnapshotWithCategories = {
    ...questionSnapshot,
    subcategory_category_mapping: Object.fromEntries(
      categoryRows.rows.map(({ subcat_id, category_id }) => [subcat_id, category_id]),
    ),
  };
  const serializedSnapshot = JSON.stringify({
    questionSnapshot: questionSnapshotWithCategories,
    scoringConfigSnapshot,
  });
  return {
    questionSnapshot: questionSnapshotWithCategories,
    scoringConfigSnapshot,
    formulaVersion,
    snapshotHash: sha256(serializedSnapshot),
    globalDurationSeconds: configuredPositiveInteger("EXAM_GLOBAL_DURATION_SECONDS", 3600),
    questionDurationSeconds: configuredPositiveInteger("EXAM_QUESTION_DURATION_SECONDS", 120),
    violationPenaltySeconds: configuredNonnegativeInteger(
      "EXAM_VIOLATION_PENALTY_SECONDS",
      300,
    ),
  };
}
