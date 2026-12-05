import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { errorResponse, readJson } from "@/lib/http";
import {
  assertParticipantSessionConfiguration,
  createParticipantSession,
  participantSessionCookie,
} from "@/lib/security/participant-session";
import { consumeRemedialLink } from "@/modules/exams/remedial.service";

const startSchema = z.object({
  token: z.string().min(1),
  instructionsAccepted: z.literal(true),
});

export async function POST(request: NextRequest) {
  try {
    const body = startSchema.parse(await readJson(request));
    assertParticipantSessionConfiguration();
    const attempt = await consumeRemedialLink(body.token);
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
