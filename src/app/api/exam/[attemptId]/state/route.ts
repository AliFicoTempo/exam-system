import { NextRequest, NextResponse } from "next/server";
import { errorResponse } from "@/lib/http";
import { requireParticipantSession } from "@/lib/security/participant-session";
import { getAttemptState } from "@/modules/exam-engine/answer-submission.service";

interface RouteContext {
  params: Promise<{ attemptId: string }>;
}

export async function GET(request: NextRequest, context: RouteContext) {
  try {
    const { attemptId } = await context.params;
    const session = requireParticipantSession(request, attemptId);
    return NextResponse.json(await getAttemptState(attemptId, session.participantId), {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch (error) {
    return errorResponse(error);
  }
}
