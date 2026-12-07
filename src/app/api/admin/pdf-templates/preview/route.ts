import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { errorResponse, readJson } from "@/lib/http";
import { requireAdminSession } from "@/lib/security/admin-session";
import {
  buildDiscAreaChart,
  buildAiListFragment,
  buildCategoryChartColumns,
  buildSubcategoryChartRows,
} from "@/modules/reports/chart-fragment.builder";
import { renderReportHtml } from "@/modules/pdf-designer/template.service";

const previewSchema = z.object({
  html_template: z.string().min(1).max(500_000),
  css_template: z.string().max(200_000),
}).strict();

export async function POST(request: NextRequest) {
  try {
    requireAdminSession(request);
    const data = previewSchema.parse(await readJson(request));
    const verificationUrl = `${(process.env.APP_BASE_URL || "http://localhost:3000").replace(/\/+$/, "")}/verify`;
    const html = renderReportHtml(
      { htmlTemplate: data.html_template, cssTemplate: data.css_template },
      {
        participant_id: "P000000001",
        attempt_number: 1,
        nama_lengkap: "Nadia Contoh",
        nik_ktp: "0000000000000000",
        tempat_lahir: "Jakarta",
        alamat_lengkap: "Jl. Contoh No. 1, Jakarta",
        phone: "6281234567890",
        email: "nadia@example.test",
        tanggal_lahir: "01-01-1990",
        completed_at: "27 November 2026, 10.00",
        final_score: "82.50",
        status_class: "pass",
        status_result: "LULUS",
        dominance: "32.50",
        influence: "25.00",
        steadiness: "17.50",
        conscientiousness: "25.00",
        disc_left_pct: "45.00",
        disc_right_pct: "34.62",
        disc_top_pct: "45.00",
        disc_bottom_pct: "34.62",
        ai_disc_summary: "Preview analisis profil DISC.",
        ai_strength_tagline: "Kekuatan utama",
        ai_strength_text: "Contoh narasi kekuatan.",
        ai_weakness_tagline: "Area pengembangan",
        ai_weakness_text: "Contoh area pengembangan.",
        ai_development_tagline: "Langkah berikutnya",
        ai_development_text: "Contoh rekomendasi pengembangan.",
        ai_analysis_status_class: "completed",
        ai_analysis_status_label: "Analisis AI berhasil dibuat",
        logo_perusahaan: process.env.COMPANY_LOGO_URL || "",
        verification_url: verificationUrl,
        verification_link: `${verificationUrl}/PREVIEW?resultId=preview`,
        verification_code: "PREVIEW",
        created_at: "27 November 2026",
      },
      {
        CATEGORY_CHART_COLUMNS: buildCategoryChartColumns([
          { id: "CAT001", name: "Pengetahuan Dasar", score: 82.5 },
          { id: "CAT002", name: "Driving Skill", score: 76 },
        ]),
        SUBCATEGORY_CHART_ROWS: buildSubcategoryChartRows([
          { id: "SUB00001", name: "Safety Knowledge", score: 90 },
          { id: "SUB00002", name: "Peraturan dan Rambu", score: 75 },
        ]),
        DISC_AREA_CHART: buildDiscAreaChart({ dPercent: 32.5, iPercent: 25, sPercent: 17.5, cPercent: 25 }),
        ai_disc_pros_html: buildAiListFragment([
          "Mampu menjaga fokus pada target dan prosedur.",
          "Mengomunikasikan keputusan dengan jelas.",
        ]),
        ai_disc_cons_html: buildAiListFragment([
          "Perlu menyediakan waktu untuk mendengar sudut pandang lain.",
          "Periksa kembali detail saat bekerja dalam tempo cepat.",
        ]),
        QUESTION_ANSWER_DETAILS:
          '<article class="question-card"><div class="question-card-head"><span class="question-number">1</span><div class="question-title"><span class="question-type">Pilihan · QT001</span><div class="question-text">Contoh rincian pertanyaan</div></div></div><div class="option-list"><div class="option-row correct-row"><span class="option-marker">A</span><div class="option-content">Contoh jawaban peserta</div><span class="option-state">Jawaban peserta · benar</span></div></div></article>',
      },
    );
    return NextResponse.json({ html });
  } catch (error) {
    return errorResponse(error);
  }
}
