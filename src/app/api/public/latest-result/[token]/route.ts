import { NextResponse } from "next/server";
import { pool } from "@/lib/db/pool";
import { errorResponse, HttpError } from "@/lib/http";
import { downloadPrivatePdf, privatePdfExists } from "@/lib/tigris/client";
import { verifyResultAccessToken } from "@/lib/security/result-access-token";

interface RouteContext { params: Promise<{ token: string }> }

export async function GET(_request: Request, context: RouteContext) {
  try {
    const { token } = await context.params;
    const access = verifyResultAccessToken(token);
    if (!access) throw new HttpError("Tautan unduhan tidak valid atau sudah kedaluwarsa.", 401);

    const result = await pool.query<{
      participant_id: string;
      attempt_number: number;
      pdf_storage_key: string | null;
    }>(
      `SELECT pt.participant_id, pt.attempt_number, r.pdf_storage_key
       FROM db_participant_test pt
       JOIN db_results r ON r.attempt_id = pt.attempt_id
       WHERE pt.attempt_id = $1 AND pt.participant_id = $2
         AND r.scoring_status = 'COMPLETED'
         AND pt.attempt_number = (
           SELECT MAX(latest.attempt_number)
           FROM db_participant_test latest
           WHERE latest.participant_id = pt.participant_id
         )`,
      [access.attemptId, access.participantId],
    );
    const row = result.rows[0];
    if (!row) throw new HttpError("Hasil ujian terbaru tidak ditemukan.", 404);
    if (!(await privatePdfExists(row.pdf_storage_key))) {
      throw new HttpError("PDF hasil terbaru belum tersedia. Hubungi administrator.", 409);
    }

    const pdf = await downloadPrivatePdf(row.pdf_storage_key!);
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
