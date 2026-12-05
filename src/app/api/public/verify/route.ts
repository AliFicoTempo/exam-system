import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { pool } from "@/lib/db/pool";
import { errorResponse, HttpError } from "@/lib/http";
import { verifyVerificationCode } from "@/lib/security/crypto-token";

const verificationQuerySchema = z.object({
  resultId: z.string().uuid(),
  code: z.string().regex(/^[A-F0-9]{12}$/i),
});

export async function GET(request: NextRequest) {
  try {
    const query = verificationQuerySchema.parse({
      resultId: request.nextUrl.searchParams.get("resultId"),
      code: request.nextUrl.searchParams.get("code"),
    });
    if (!verifyVerificationCode(query.resultId, query.code)) {
      throw new HttpError("Dokumen tidak ditemukan atau kode verifikasi tidak valid.", 404);
    }

    const result = await pool.query<{
      full_name: string;
      attempt_number: number;
      pdf_generated_at: Date;
      pdf_hash: string;
    }>(
      `SELECT p.full_name, pt.attempt_number, r.pdf_generated_at, r.pdf_hash
       FROM db_results r
       JOIN db_participant_test pt ON pt.attempt_id = r.attempt_id
       JOIN db_participants p ON p.participant_id = pt.participant_id
       WHERE r.result_id = $1 AND r.pdf_storage_key IS NOT NULL
         AND r.pdf_hash IS NOT NULL AND r.pdf_generated_at IS NOT NULL`,
      [query.resultId],
    );
    const document = result.rows[0];
    if (!document) {
      throw new HttpError("Dokumen tidak ditemukan atau kode verifikasi tidak valid.", 404);
    }

    return NextResponse.json(
      {
        valid: true,
        participantName: document.full_name,
        attemptNumber: document.attempt_number,
        generatedAt: document.pdf_generated_at,
        pdfHash: document.pdf_hash,
      },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (error) {
    return errorResponse(error);
  }
}
