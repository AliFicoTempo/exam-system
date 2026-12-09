import { pool } from "@/lib/db/pool";
import { deletePrivatePdf } from "@/lib/tigris/client";
import { escapeHtml } from "@/lib/security/html-escape";
import { signVerificationCode } from "@/lib/security/crypto-token";
import { aiOutputSchema, type AiOutput } from "@/lib/validators/ai-output.schema";
import { analyzeAssessment } from "@/modules/ai-analysis/ai-analyzer.service";
import { getPublishedPdfTemplate, renderReportHtml } from "@/modules/pdf-designer/template.service";
import type {
  AiAnalysisAnswer,
  AiAnalysisInput,
  AiAnalysisMetric,
} from "@/types/ai.types";
import {
  buildDiscAreaChart,
  buildAiListFragment,
  buildCategoryChartColumns,
  buildSubcategoryChartRows,
  calculateDiscQuadrantScale,
  formatPercent,
  type DiscPercentages,
} from "./chart-fragment.builder";
import { generateAndUploadReportPdf } from "./pdf-generator.service";

interface SnapshotAnswer {
  answer_id: string;
  answer_text: string;
  is_true: boolean;
  answer_url?: string | null;
}

interface SnapshotQuestion {
  question_id: string;
  type_id: string;
  is_scored: boolean;
  question_text: string;
  question_url?: string | null;
  answers: SnapshotAnswer[];
}

interface ReportRow {
  result_id: string;
  attempt_id: string;
  final_score: string | null;
  status_result: "LULUS" | "GAGAL" | null;
  attempt_number: number;
  participant_id: string;
  full_name: string;
  nik: string;
  birth_place: string;
  full_address: string;
  phone: string;
  email: string;
  date_of_birth: string;
  completed_at: Date | string | null;
  date_of_birth_password: string;
  ai_analysis_status: "PENDING" | "PROCESSING" | "COMPLETED" | "FAILED";
  ai_analysis: unknown;
  pdf_storage_key: string | null;
  question_snapshot: { questions: SnapshotQuestion[] };
}

interface AnswerRow {
  question_id: string;
  answer_id: string | null;
  essay_answer: string | null;
  is_true: boolean | null;
}

const AI_FALLBACK: AiOutput = {
  disc_summary:
    "Analisis naratif otomatis belum tersedia. Skor dan profil pada laporan tetap berasal dari hasil perhitungan asesmen.",
  disc_pros: ["Gunakan hasil skor sebagai bahan diskusi, bukan satu-satunya dasar penilaian."],
  disc_cons: ["Belum ada catatan kualitatif otomatis untuk profil ini."],
  strength_tagline: "Hasil kompetensi Anda",
  strength_text:
    "Bagian skor dan indikator pada laporan menyajikan hasil terukur dari asesmen yang telah diselesaikan.",
  weakness_tagline: "Ruang untuk ditinjau",
  weakness_text:
    "Belum ada analisis kualitatif otomatis. Tinjau kembali indikator yang skornya masih dapat ditingkatkan.",
  development_tagline: "Langkah berikutnya",
  development_text:
    "Gunakan hasil ini bersama umpan balik dan konteks kerja untuk menentukan langkah pengembangan yang sesuai.",
};

function displayDateTime(value: Date | string | null): string {
  if (!value) return "Tidak tersedia";
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "Tidak tersedia";
  return new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta",
    dateStyle: "long",
    timeStyle: "short",
  }).format(date);
}

function createAnalysisAnswers(
  questions: SnapshotQuestion[],
  answers: AnswerRow[],
): AiAnalysisAnswer[] {
  const answerByQuestion = new Map(answers.map((answer) => [answer.question_id, answer]));
  return questions.map((question) => {
    const answer = answerByQuestion.get(question.question_id);
    const selected = answer?.answer_id
      ? question.answers.find((item) => item.answer_id === answer.answer_id)
      : undefined;
    return {
      questionId: question.question_id,
      questionText: question.question_text,
      questionType: question.type_id,
      isScored: question.is_scored,
      answerText: answer?.essay_answer ?? selected?.answer_text ?? "(Tidak dijawab)",
      isCorrect: question.is_scored ? answer?.is_true ?? null : null,
    };
  });
}

function safeImageUrl(value: string | null | undefined): string | null {
  if (!value) return null;
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:" ? value : null;
  } catch {
    return null;
  }
}

function imageMarkup(value: string | null | undefined, alt: string): string {
  const url = safeImageUrl(value);
  return url
    ? `<img class="question-media" src="${escapeHtml(url)}" alt="${escapeHtml(alt)}" />`
    : "";
}

function buildQuestionAnswerDetails(
  questions: SnapshotQuestion[],
  answers: AnswerRow[],
): string {
  const answerByQuestion = new Map(answers.map((answer) => [answer.question_id, answer]));
  if (questions.length === 0) return '<p class="empty-questions">Tidak ada detail pertanyaan pada snapshot ujian.</p>';

  return questions.map((question, index) => {
    const participantAnswer = answerByQuestion.get(question.question_id);
    const isEssay = ["QT002", "ESSAY"].includes(question.type_id.toUpperCase());
    const selectedId = participantAnswer?.answer_id ?? null;
    const questionImage = imageMarkup(question.question_url, `Gambar pertanyaan ${index + 1}`);
    const questionText = escapeHtml(question.question_text).replace(/\r?\n/g, "<br>");
    let answerContent = "";

    if (isEssay) {
      const essay = participantAnswer?.essay_answer?.trim();
      answerContent = `<div class="essay-answer"><span class="essay-answer-label">Jawaban esai peserta</span><p>${essay ? escapeHtml(essay).replace(/\r?\n/g, "<br>") : "Tidak dijawab"}</p></div>`;
    } else if (question.answers.length === 0) {
      answerContent = '<p class="empty-questions">Opsi jawaban tidak tersedia pada snapshot.</p>';
    } else {
      const noChoiceAnswer = !selectedId
        ? '<p class="answer-empty">Peserta tidak memilih jawaban untuk pertanyaan ini.</p>'
        : "";
      answerContent = `<div class="option-list">${noChoiceAnswer}${question.answers.map((option, optionIndex) => {
        const selected = option.answer_id === selectedId;
        const correct = question.is_scored && option.is_true;
        let rowClass = "";
        let stateLabel = "";
        if (!question.is_scored && selected) {
          rowClass = "selected-neutral-row";
          stateLabel = "Dipilih peserta";
        } else if (question.is_scored && selected && correct) {
          rowClass = "correct-row";
          stateLabel = "Jawaban peserta · benar";
        } else if (question.is_scored && selected && !correct) {
          rowClass = "selected-wrong-row";
          stateLabel = "Jawaban peserta · tidak tepat";
        } else if (correct) {
          rowClass = "correct-row";
          stateLabel = "Kunci jawaban";
        }
        const marker = String.fromCharCode(65 + (optionIndex % 26));
        return `<div class="option-row ${rowClass}"><span class="option-marker">${marker}</span><div class="option-content">${escapeHtml(option.answer_text).replace(/\r?\n/g, "<br>")}${imageMarkup(option.answer_url, `Gambar opsi ${marker}`)}</div>${stateLabel ? `<span class="option-state">${stateLabel}</span>` : ""}</div>`;
      }).join("")}</div>`;
    }

    const questionType = isEssay ? "Esai" : `Pilihan · ${escapeHtml(question.type_id)}`;
    return `<article class="question-card"><div class="question-card-head"><span class="question-number">${index + 1}</span><div class="question-title"><span class="question-type">${questionType}${question.is_scored ? " · Dinilai" : " · Tidak memengaruhi skor akhir"}</span><div class="question-text">${questionText}</div>${questionImage}</div></div>${answerContent}</article>`;
  }).join("\n");
}

async function loadReportData(resultId: string): Promise<{
  report: ReportRow;
  categories: AiAnalysisMetric[];
  subcategories: AiAnalysisMetric[];
  disc: DiscPercentages | null;
  answers: AiAnalysisAnswer[];
  answerRows: AnswerRow[];
}> {
  const result = await pool.query<ReportRow>(
    `SELECT r.result_id, r.attempt_id, r.final_score, r.status_result,
            pt.attempt_number, pt.participant_id, pt.question_snapshot,
            p.full_name, p.nik, p.birth_place, p.full_address, p.phone, p.email,
            TO_CHAR(p.date_of_birth, 'DD-MM-YYYY') AS date_of_birth,
            TO_CHAR(p.date_of_birth, 'DDMMYYYY') AS date_of_birth_password,
            pt.completed_at, r.ai_analysis_status, r.ai_analysis,
            r.pdf_storage_key
     FROM db_results r
     JOIN db_participant_test pt ON pt.attempt_id = r.attempt_id
     JOIN db_participants p ON p.participant_id = pt.participant_id
     WHERE r.result_id = $1 AND r.scoring_status = 'COMPLETED'`,
    [resultId],
  );
  const report = result.rows[0];
  if (!report || report.final_score === null || !report.status_result) {
    throw new Error("A completed scored result is required to generate a report.");
  }

  const [categoryResult, subcategoryResult, discResult, answersResult] = await Promise.all([
    pool.query<{ id: string; name: string; score: string }>(
      `SELECT a.category_id AS id, c.category_name AS name, a.score_point AS score
       FROM db_analizes a
       JOIN db_category c ON c.category_id = a.category_id
       WHERE a.result_id = $1 AND a.category_id IS NOT NULL
       ORDER BY c.category_name`,
      [resultId],
    ),
    pool.query<{ id: string; name: string; score: string }>(
      `SELECT a.subcat_id AS id, s.subcat_name AS name, a.score_point AS score
       FROM db_analizes a
       JOIN db_subcat s ON s.subcat_id = a.subcat_id
       WHERE a.result_id = $1 AND a.subcat_id IS NOT NULL
       ORDER BY s.subcat_name`,
      [resultId],
    ),
    pool.query<{
      d_percent: string;
      i_percent: string;
      s_percent: string;
      c_percent: string;
    }>(
      `SELECT d_percent, i_percent, s_percent, c_percent
       FROM db_disc WHERE result_id = $1`,
      [resultId],
    ),
    pool.query<AnswerRow>(
      `SELECT question_id, answer_id, essay_answer, is_true
       FROM db_participants_answer WHERE attempt_id = $1`,
      [report.attempt_id],
    ),
  ]);
  const discRow = discResult.rows[0];
  const disc = discRow
    ? {
        dPercent: Number(discRow.d_percent),
        iPercent: Number(discRow.i_percent),
        sPercent: Number(discRow.s_percent),
        cPercent: Number(discRow.c_percent),
      }
    : null;
  const toMetric = (item: { id: string; name: string; score: string }) => ({
    id: item.id,
    name: item.name,
    score: Number(item.score),
  });
  return {
    report,
    categories: categoryResult.rows.map(toMetric),
    subcategories: subcategoryResult.rows.map(toMetric),
    disc,
    answers: createAnalysisAnswers(
      report.question_snapshot.questions,
      answersResult.rows,
    ),
    answerRows: answersResult.rows,
  };
}

async function setAiFailure(resultId: string): Promise<void> {
  await pool.query(
    `UPDATE db_results
     SET ai_analysis = NULL, ai_analysis_status = 'FAILED',
         ai_model = NULL, ai_prompt_version = 'assessment-report-v1'
     WHERE result_id = $1 AND scoring_status = 'COMPLETED'`,
    [resultId],
  );
}

async function processReport(resultId: string, forceRegeneratePdf = false): Promise<void> {
  const data = await loadReportData(resultId);
  if (
    data.report.pdf_storage_key &&
    !forceRegeneratePdf &&
    data.report.ai_analysis_status === "COMPLETED" &&
    parseStoredAiAnalysis(data.report.ai_analysis)
  ) {
    return;
  }
  const aiInput: AiAnalysisInput = {
    finalScore: Number(data.report.final_score),
    statusResult: data.report.status_result as "LULUS" | "GAGAL",
    categories: data.categories,
    subcategories: data.subcategories,
    disc: data.disc
      ? {
          dominance: data.disc.dPercent,
          influence: data.disc.iPercent,
          steadiness: data.disc.sPercent,
          conscientiousness: data.disc.cPercent,
        }
      : null,
    answers: data.answers,
  };

  let aiAnalysis = AI_FALLBACK;
  let aiStatus: "COMPLETED" | "FAILED" = "FAILED";
  if (data.report.ai_analysis_status === "COMPLETED") {
    aiAnalysis = parseStoredAiAnalysis(data.report.ai_analysis) ?? AI_FALLBACK;
    aiStatus = parseStoredAiAnalysis(data.report.ai_analysis) ? "COMPLETED" : "FAILED";
  } else {
    const claim = await pool.query(
      `UPDATE db_results SET ai_analysis_status = 'PROCESSING'
       WHERE result_id = $1 AND scoring_status = 'COMPLETED'
         AND ai_analysis_status IN ('PENDING', 'FAILED', 'PROCESSING')
       RETURNING result_id`,
      [resultId],
    );
    if (claim.rowCount === 0) return;
    try {
      const generated = await analyzeAssessment(aiInput);
      aiAnalysis = generated.analysis;
      aiStatus = "COMPLETED";
      await pool.query(
        `UPDATE db_results
         SET ai_analysis = $2::jsonb, ai_analysis_status = 'COMPLETED',
             ai_model = $3, ai_prompt_version = $4, ai_generated_at = NOW()
         WHERE result_id = $1 AND scoring_status = 'COMPLETED'
           AND ai_analysis_status = 'PROCESSING'`,
        [
          resultId,
          JSON.stringify(generated.analysis),
          `${generated.provider}:${generated.model}`,
          generated.promptVersion,
        ],
      );
    } catch (error) {
      console.error("AI analysis failed; generating the report with safe fallback text.", error);
      await setAiFailure(resultId);
    }
  }

  const template = await getPublishedPdfTemplate();
  const verificationCode = signVerificationCode(resultId);
  const verificationUrl = `${(process.env.APP_BASE_URL || "http://localhost:3000").replace(/\/+$/, "")}/verify`;
  const scale = calculateDiscQuadrantScale(data.disc);
  const values = {
    participant_id: data.report.participant_id,
    attempt_number: data.report.attempt_number,
    nama_lengkap: data.report.full_name,
    nik_ktp: data.report.nik,
    tempat_lahir: data.report.birth_place,
    alamat_lengkap: data.report.full_address,
    phone: data.report.phone,
    email: data.report.email,
    tanggal_lahir: data.report.date_of_birth,
    completed_at: displayDateTime(data.report.completed_at),
    final_score: formatPercent(Number(data.report.final_score)),
    status_class: data.report.status_result === "LULUS" ? "pass" : "fail",
    status_result: data.report.status_result,
    dominance: formatPercent(data.disc?.dPercent ?? 0),
    influence: formatPercent(data.disc?.iPercent ?? 0),
    steadiness: formatPercent(data.disc?.sPercent ?? 0),
    conscientiousness: formatPercent(data.disc?.cPercent ?? 0),
    ...Object.fromEntries(
      Object.entries(scale).map(([key, value]) => [key, formatPercent(value)]),
    ),
    ai_disc_summary: aiAnalysis.disc_summary,
    ai_strength_tagline: aiAnalysis.strength_tagline,
    ai_strength_text: aiAnalysis.strength_text,
    ai_weakness_tagline: aiAnalysis.weakness_tagline,
    ai_weakness_text: aiAnalysis.weakness_text,
    ai_development_tagline: aiAnalysis.development_tagline,
    ai_development_text: aiAnalysis.development_text,
    logo_perusahaan: process.env.COMPANY_LOGO_URL || "",
    verification_url: verificationUrl,
    verification_link: `${verificationUrl}/${encodeURIComponent(verificationCode)}?resultId=${encodeURIComponent(resultId)}`,
    verification_code: verificationCode,
    created_at: displayDateTime(new Date()),
    ai_analysis_status_class: aiStatus === "COMPLETED" ? "completed" : "failed",
    ai_analysis_status_label: aiStatus === "COMPLETED" ? "Analisis AI berhasil dibuat" : "Analisis AI tidak tersedia · menggunakan teks fallback",
  };
  const html = renderReportHtml(template, values, {
    CATEGORY_CHART_COLUMNS: buildCategoryChartColumns(data.categories),
    SUBCATEGORY_CHART_ROWS: buildSubcategoryChartRows(data.subcategories),
    DISC_AREA_CHART: buildDiscAreaChart(data.disc),
    ai_disc_pros_html: buildAiListFragment(aiAnalysis.disc_pros),
    ai_disc_cons_html: buildAiListFragment(aiAnalysis.disc_cons),
    QUESTION_ANSWER_DETAILS: buildQuestionAnswerDetails(
      data.report.question_snapshot.questions,
      data.answerRows,
    ),
  });
  const { storageKey, pdfHash } = await generateAndUploadReportPdf({
    html,
    password: data.report.date_of_birth_password,
    fileName: `assessment-${data.report.participant_id}-${data.report.attempt_number}.pdf`,
  });

  let savedRowCount: number | null = null;
  try {
    const saved = await pool.query(
      `UPDATE db_results
       SET pdf_template_id = $2, pdf_storage_key = $3, pdf_hash = $4,
           pdf_generated_at = NOW()
       WHERE result_id = $1 AND scoring_status = 'COMPLETED'
       RETURNING result_id`,
      [resultId, template.templateId, storageKey, pdfHash],
    );
    savedRowCount = saved.rowCount;
  } catch (error) {
    // The upload is not useful if its object key could not be saved in Neon.
    try {
      await deletePrivatePdf(storageKey);
    } catch (cleanupError) {
      console.error("Could not delete an uncommitted Tigris PDF object.", cleanupError);
    }
    throw error;
  }

  if (savedRowCount !== 1) {
    // Do not leave an unreferenced object if the result changed during generation.
    try {
      await deletePrivatePdf(storageKey);
    } catch (error) {
      console.error("Could not delete an uncommitted Tigris PDF object.", error);
    }
    throw new Error("The generated PDF could not be attached to the completed result.");
  }

  // Keep the previous Tigris object only until the replacement is committed.
  // Legacy storage identifiers are intentionally not sent to Tigris for deletion.
  if (data.report.pdf_storage_key && data.report.pdf_storage_key !== storageKey) {
    try {
      await deletePrivatePdf(data.report.pdf_storage_key);
    } catch (error) {
      console.error("Could not delete the previous Tigris PDF object.", error);
    }
  }
}

export async function processReportPipeline(
  resultId: string,
  options: { forceRegeneratePdf?: boolean } = {},
): Promise<void> {
  if (!resultId.trim()) throw new Error("A result ID is required.");
  const lockClient = await pool.connect();
  let locked = false;
  try {
    const lockResult = await lockClient.query<{ locked: boolean }>(
      `SELECT pg_try_advisory_lock(hashtextextended($1, 0)) AS locked`,
      [resultId],
    );
    locked = lockResult.rows[0]?.locked === true;
    if (!locked) return;
    await processReport(resultId, options.forceRegeneratePdf);
  } finally {
    if (locked) {
      try {
        await lockClient.query(
          `SELECT pg_advisory_unlock(hashtextextended($1, 0))`,
          [resultId],
        );
      } finally {
        lockClient.release();
      }
    } else {
      lockClient.release();
    }
  }
}

export function parseStoredAiAnalysis(value: unknown): AiOutput | null {
  const result = aiOutputSchema.safeParse(value);
  return result.success ? result.data : null;
}
