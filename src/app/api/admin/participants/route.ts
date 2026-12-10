import { NextRequest, NextResponse } from "next/server";
import { pool } from "@/lib/db/pool";
import { errorResponse } from "@/lib/http";
import { requireAdminSession } from "@/lib/security/admin-session";
import { privatePdfExists } from "@/lib/tigris/client";

export async function GET(request: NextRequest) {
  try {
    requireAdminSession(request);
    const result = await pool.query(
      `SELECT p.participant_id, p.full_name, p.nik, p.phone, p.email,
              pt.attempt_id, pt.attempt_number, pt.attempt_status,
              pt.started_at, pt.completed_at, r.result_id,
              r.final_score, r.status_result, r.pdf_storage_key,
              r.ai_analysis_status
       FROM db_participants p
       JOIN db_participant_test pt ON pt.participant_id = p.participant_id
       LEFT JOIN db_results r ON r.attempt_id = pt.attempt_id
       ORDER BY pt.started_at DESC`,
    );
    const attempts = await Promise.all(result.rows.map(async (attempt) => ({
      ...attempt,
      pdf_available: await privatePdfExists(attempt.pdf_storage_key),
    })));
    return NextResponse.json(
      { attempts },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (error) {
    return errorResponse(error);
  }
}
