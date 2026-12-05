import { NextRequest, NextResponse } from "next/server";
import { pool } from "@/lib/db/pool";
import { errorResponse } from "@/lib/http";
import { requireAdminSession } from "@/lib/security/admin-session";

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
    return NextResponse.json(
      { attempts: result.rows },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (error) {
    return errorResponse(error);
  }
}
