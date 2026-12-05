import { NextRequest, NextResponse } from "next/server";
import { errorResponse } from "@/lib/http";
import { requireParticipantSession } from "@/lib/security/participant-session";
import { finishAttempt } from "@/modules/exam-engine/exam-completion.service";

interface RouteContext {
  params: Promise<{ attemptId: string }>;
}

export async function POST(request: NextRequest, context: RouteContext) {
  try {
    const { attemptId } = await context.params;
    const session = requireParticipantSession(request, attemptId);
    return NextResponse.json(await finishAttempt(attemptId, session.participantId));
  } catch (error) {
    return errorResponse(error);
  }
}
