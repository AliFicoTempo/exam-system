import { NextRequest, NextResponse } from "next/server";
import { pool } from "@/lib/db/pool";
import { errorResponse, HttpError } from "@/lib/http";
import { downloadPrivatePdf } from "@/lib/tigris/client";
import { requireAdminSession } from "@/lib/security/admin-session";
import { readParticipantSession } from "@/lib/security/participant-session";
import { requireParticipantSession } from "@/lib/security/participant-session";

interface RouteContext {
  params: Promise<{ attemptId: string }>;
}

export async function GET(request: NextRequest, context: RouteContext) {
  try {
    const { attemptId } = await context.params;
    const participantSession = readParticipantSession(request);
    let participantId: string | null = null;
    if (participantSession?.attemptId === attemptId) {
      participantId = requireParticipantSession(request, attemptId).participantId;
    } else {
      requireAdminSession(request);
    }
    const result = await pool.query<{
      pdf_storage_key: string | null;
      participant_id: string;
      attempt_number: number;
    }>(
      `SELECT r.pdf_storage_key, pt.participant_id, pt.attempt_number
       FROM db_results r
       JOIN db_participant_test pt ON pt.attempt_id = r.attempt_id
       WHERE pt.attempt_id = $1
         AND ($2::varchar IS NULL OR pt.participant_id = $2)
         AND r.scoring_status = 'COMPLETED'`,
      [attemptId, participantId],
    );
    const row = result.rows[0];
    if (!row) throw new HttpError("Hasil ujian tidak ditemukan.", 404);
    if (!row.pdf_storage_key) {
      throw new HttpError("PDF belum selesai dibuat. Silakan coba beberapa saat lagi.", 409);
    }
    if (!row.pdf_storage_key.startsWith("reports/")) {
      throw new HttpError(
        "PDF lama belum dipindahkan ke Tigris. Minta admin membuat ulang laporan PDF.",
        409,
      );
    }

    let pdf: Buffer;
    try {
      pdf = await downloadPrivatePdf(row.pdf_storage_key);
    } catch (error) {
      console.error("Tigris PDF download failed.", error);
      throw new HttpError(
        "File PDF tidak ditemukan atau tidak dapat diakses di penyimpanan. Minta admin membuat ulang PDF.",
        502,
      );
    }
    return new NextResponse(new Uint8Array(pdf), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="assessment-${row.participant_id}-${row.attempt_number}.pdf"`,
        "Cache-Control": "private, no-store",
      },
    });
  } catch (error) {
    return errorResponse(error);
  }
}
