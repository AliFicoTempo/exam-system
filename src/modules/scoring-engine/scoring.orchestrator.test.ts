import assert from "node:assert/strict";
import test from "node:test";
import { calculateScores } from "./scoring.orchestrator";
import { normalizeDiscProfile } from "./disc.normalizer";
import type { QuestionSnapshot, ScoringConfigSnapshot } from "@/types/snapshot.types";

test("scores snapshot answers, essay phrases, category averages, and DISC", () => {
  const questionSnapshot: QuestionSnapshot = {
    subcategory_category_mapping: {
      SUB00009: "CAT003",
      SUB00011: "CAT004",
      SUB00012: "CAT004",
      SUB00013: "CAT004",
      SUB00014: "CAT004",
    },
    questions: [
      {
        question_id: "Q1",
        type_id: "MC",
        is_scored: true,
        question_text: "Q1",
        answers: [
          {
            answer_id: "A1",
            answer_text: "Benar",
            is_true: true,
            values: [
              { subcat_id: "SUB00011", subcat_value: 2 },
              { subcat_id: "SUB00013", subcat_value: 1 },
            ],
          },
          {
            answer_id: "A2",
            answer_text: "Salah",
            is_true: false,
            values: [],
          },
        ],
      },
      {
        question_id: "Q2",
        type_id: "MC",
        is_scored: true,
        question_text: "Q2",
        answers: [
          {
            answer_id: "A3",
            answer_text: "Benar",
            is_true: true,
            values: [{ subcat_id: "SUB00012", subcat_value: 1 }],
          },
          {
            answer_id: "A4",
            answer_text: "Salah",
            is_true: false,
            values: [],
          },
        ],
      },
      {
        question_id: "Q3",
        type_id: "LIKERT",
        is_scored: false,
        question_text: "Q3",
        answers: [
          {
            answer_id: "A5",
            answer_text: "Rendah",
            is_true: false,
            values: [{ subcat_id: "SUB00014", subcat_value: 5 }],
          },
          {
            answer_id: "A6",
            answer_text: "Tinggi",
            is_true: false,
            values: [{ subcat_id: "SUB00014", subcat_value: 10 }],
          },
        ],
      },
      {
        question_id: "Q4",
        type_id: "ESSAY",
        is_scored: false,
        question_text: "Q4",
        answers: [],
      },
    ],
  };
  const scoringConfigSnapshot: ScoringConfigSnapshot = {
    formula_version: "v1",
    passing_grade: 75,
    disc_subcat_mapping: {
      ekstrovert: "SUB00011",
      introvert: "SUB00012",
      task_oriented: "SUB00013",
      people_oriented: "SUB00014",
    },
    essay_phrase_rules: [
      {
        question_id: "Q4",
        subcat_id: "SUB00009",
        max_score: 10,
        phrases: [
          { keyword: "tanggung jawab", weight: 5 },
          { keyword: "prosedur keselamatan", weight: 5 },
        ],
      },
    ],
  };

  const result = calculateScores({
    questionSnapshot,
    scoringConfigSnapshot,
    answers: [
      { question_id: "Q1", answer_id: "A1" },
      { question_id: "Q2", answer_id: "A4" },
      { question_id: "Q3", answer_id: "A5" },
      { question_id: "Q4", essay_answer: "TANGGUNG   JAWAB" },
    ],
  });

  test("corrects DISC rounding to exactly 100.00 with stable tie priority", () => {
    const profile = normalizeDiscProfile(
      {
        SUB00011: 1,
        SUB00012: 1,
        SUB00013: 2,
        SUB00014: 12,
      },
      {
        ekstrovert: "SUB00011",
        introvert: "SUB00012",
        task_oriented: "SUB00013",
        people_oriented: "SUB00014",
      },
    );

    assert.deepEqual(
      [
        profile?.d_percent,
        profile?.i_percent,
        profile?.s_percent,
        profile?.c_percent,
      ],
      [9.38, 40.61, 40.63, 9.38],
    );
    assert.equal(
      Number(
        (
          (profile?.d_percent ?? 0) +
          (profile?.i_percent ?? 0) +
          (profile?.s_percent ?? 0) +
          (profile?.c_percent ?? 0)
        ).toFixed(2),
      ),
      100,
    );
    assert.equal(
      normalizeDiscProfile(
        { SUB00011: 0, SUB00012: 0, SUB00013: 0, SUB00014: 0 },
        {
          ekstrovert: "SUB00011",
          introvert: "SUB00012",
          task_oriented: "SUB00013",
          people_oriented: "SUB00014",
        },
      ),
      null,
    );
  });

  assert.equal(result.finalScore, 50);
  assert.equal(result.statusResult, "GAGAL");
  assert.equal(
    result.subcategoryScores.find((score) => score.subcatId === "SUB00009")?.score,
    50,
  );
  assert.equal(
    result.subcategoryScores.find((score) => score.subcatId === "SUB00014")?.score,
    50,
  );
  assert.equal(
    result.categoryScores.find((score) => score.categoryId === "CAT004")?.score,
    62.5,
  );
  assert.deepEqual(result.disc, {
    dPercent: 40,
    iPercent: 30,
    sPercent: 10,
    cPercent: 20,
  });
});
