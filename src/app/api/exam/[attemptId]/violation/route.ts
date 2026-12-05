import { NextRequest, NextResponse } from "next/server";
import { errorResponse, readJson } from "@/lib/http";
import { requireParticipantSession } from "@/lib/security/participant-session";
import { recordViolation } from "@/modules/exam-engine/violation.service";

interface RouteContext {
  params: Promise<{ attemptId: string }>;
}

export async function POST(request: NextRequest, context: RouteContext) {
  try {
    const { attemptId } = await context.params;
    const session = requireParticipantSession(request, attemptId);
    const result = await recordViolation(
      attemptId,
      session.participantId,
      await readJson(request),
    );
    return NextResponse.json(result, { status: result.recorded ? 201 : 200 });
  } catch (error) {
    return errorResponse(error);
  }
}
