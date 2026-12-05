import { createHmac, timingSafeEqual } from "node:crypto";
import type { NextRequest } from "next/server";
import { HttpError } from "@/lib/http";

const COOKIE_NAME = "participant_exam";
const SESSION_TTL_SECONDS = 12 * 60 * 60;

interface ParticipantSession {
  attemptId: string;
  participantId: string;
  expiresAt: number;
}

function secret(): string {
  const value = process.env.PARTICIPANT_SESSION_SECRET;
  if (!value || Buffer.byteLength(value) < 32) {
    throw new Error("PARTICIPANT_SESSION_SECRET must contain at least 32 bytes.");
  }
  return value;
}

export function assertParticipantSessionConfiguration(): void {
  secret();
}

function sign(payload: string): string {
  return createHmac("sha256", secret()).update(payload).digest("base64url");
}

export function createParticipantSession(
  attemptId: string,
  participantId: string,
): { value: string; maxAge: number } {
  const payload = Buffer.from(
    JSON.stringify({
      attemptId,
      participantId,
      expiresAt: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS,
    }),
  ).toString("base64url");
  return { value: `${payload}.${sign(payload)}`, maxAge: SESSION_TTL_SECONDS };
}

export function readParticipantSession(request: NextRequest): ParticipantSession | null {
  const value = request.cookies.get(COOKIE_NAME)?.value;
  if (!value) return null;
  const [payload, signature, extra] = value.split(".");
  if (!payload || !signature || extra) return null;
  const expected = Buffer.from(sign(payload));
  const supplied = Buffer.from(signature);
  if (expected.length !== supplied.length || !timingSafeEqual(expected, supplied)) return null;
  try {
    const session = JSON.parse(
      Buffer.from(payload, "base64url").toString("utf8"),
    ) as ParticipantSession;
    if (
      typeof session.attemptId !== "string" ||
      typeof session.participantId !== "string" ||
      typeof session.expiresAt !== "number" ||
      session.expiresAt <= Math.floor(Date.now() / 1000)
    ) {
      return null;
    }
    return session;
  } catch {
    return null;
  }
}

export function requireParticipantSession(
  request: NextRequest,
  attemptId: string,
): ParticipantSession {
  const session = readParticipantSession(request);
  if (!session || session.attemptId !== attemptId) {
    throw new HttpError("Sesi ujian tidak valid atau telah berakhir.", 401);
  }
  return session;
}

export const participantSessionCookie = {
  name: COOKIE_NAME,
  options: {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict" as const,
    path: "/",
  },
};
