import { NextRequest, NextResponse } from "next/server";
import { errorResponse, readJson } from "@/lib/http";
import {
  assertParticipantSessionConfiguration,
  createParticipantSession,
  participantSessionCookie,
} from "@/lib/security/participant-session";
import { startInitialAttempt } from "@/modules/exams/exam-start.service";

export async function POST(request: NextRequest) {
  try {
    const body = await readJson(request);
    assertParticipantSessionConfiguration();
    const attempt = await startInitialAttempt(body);
    const session = createParticipantSession(attempt.attemptId, attempt.participantId);
    const response = NextResponse.json(attempt, { status: 201 });
    response.cookies.set(participantSessionCookie.name, session.value, {
      ...participantSessionCookie.options,
      maxAge: session.maxAge,
    });
    return response;
  } catch (error) {
    return errorResponse(error);
  }
}
