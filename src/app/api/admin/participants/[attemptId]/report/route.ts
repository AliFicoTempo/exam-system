import { NextRequest, NextResponse } from "next/server";
import { pool } from "@/lib/db/pool";
import { errorResponse, HttpError } from "@/lib/http";
import { requireAdminSession } from "@/lib/security/admin-session";
import { processReportPipeline } from "@/modules/reports/report-pipeline.worker";

interface RouteContext {
  params: Promise<{ attemptId: string }>;
}

export async function POST(request: NextRequest, context: RouteContext) {
  try {
    requireAdminSession(request);
    const { attemptId } = await context.params;
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(attemptId)) {
      throw new HttpError("ID percobaan tidak valid.", 400);
    }

    const result = await pool.query<{ result_id: string; pdf_storage_key: string | null }>(
      `SELECT result_id, pdf_storage_key
       FROM db_results
       WHERE attempt_id = $1 AND scoring_status = 'COMPLETED'`,
      [attemptId],
    );
    const row = result.rows[0];
    if (!row) throw new HttpError("Hasil ujian yang sudah selesai tidak ditemukan.", 404);

    try {
      await processReportPipeline(row.result_id, { forceRegeneratePdf: true });
    } catch (error) {
      console.error("Admin-triggered report generation failed.", error);
      throw new HttpError(
        "Pembuatan PDF gagal. Periksa konfigurasi Tigris, Playwright, qpdf, dan log server.",
        502,
      );
    }

    const generated = await pool.query<{ pdf_storage_key: string | null }>(
      "SELECT pdf_storage_key FROM db_results WHERE result_id = $1",
      [row.result_id],
    );
    if (!generated.rows[0]?.pdf_storage_key) {
      throw new HttpError(
        "PDF belum berhasil dibuat. Periksa konfigurasi Tigris dan log server, lalu coba lagi.",
        502,
      );
    }
    if (generated.rows[0].pdf_storage_key === row.pdf_storage_key) {
      throw new HttpError(
        "PDF belum berhasil diperbarui. Periksa apakah proses pembuatan lain masih berjalan, lalu coba lagi.",
        409,
      );
    }

    return NextResponse.json({ pdfAvailable: true });
  } catch (error) {
    return errorResponse(error);
  }
}
