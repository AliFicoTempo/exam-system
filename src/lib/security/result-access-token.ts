import { createHmac, timingSafeEqual } from "node:crypto";

const TOKEN_TTL_MS = 15 * 60 * 1000;

function secret(): string {
  const value = process.env.PARTICIPANT_SESSION_SECRET;
  if (!value || Buffer.byteLength(value) < 32) {
    throw new Error("PARTICIPANT_SESSION_SECRET must contain at least 32 bytes.");
  }
  return value;
}

function signature(payload: string): string {
  return createHmac("sha256", secret()).update(payload).digest("base64url");
}

export function createResultAccessToken(participantId: string, attemptId: string): string {
  const payload = Buffer.from(JSON.stringify({
    participantId,
    attemptId,
    expiresAt: Date.now() + TOKEN_TTL_MS,
  })).toString("base64url");
  return `${payload}.${signature(payload)}`;
}

export function verifyResultAccessToken(token: string): {
  participantId: string;
  attemptId: string;
} | null {
  try {
    const [payload, suppliedSignature, extra] = token.split(".");
    if (!payload || !suppliedSignature || extra) return null;
    const expected = Buffer.from(signature(payload));
    const supplied = Buffer.from(suppliedSignature);
    if (expected.length !== supplied.length || !timingSafeEqual(expected, supplied)) return null;
    const value = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as {
      participantId?: unknown;
      attemptId?: unknown;
      expiresAt?: unknown;
    };
    if (
      typeof value.participantId !== "string" ||
      typeof value.attemptId !== "string" ||
      typeof value.expiresAt !== "number" ||
      value.expiresAt <= Date.now()
    ) return null;
    return { participantId: value.participantId, attemptId: value.attemptId };
  } catch {
    return null;
  }
}
