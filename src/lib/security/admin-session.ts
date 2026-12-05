import {
  createHmac,
  randomBytes,
  timingSafeEqual,
} from "node:crypto";
import type { NextRequest } from "next/server";
import { HttpError } from "@/lib/http";

const COOKIE_NAME = "admin_session";
const SESSION_TTL_SECONDS = 8 * 60 * 60;

interface AdminSession {
  adminId: string;
  expiresAt: number;
}

function sessionSecret(): string {
  const secret = process.env.ADMIN_SESSION_SECRET;
  if (!secret || Buffer.byteLength(secret) < 32) {
    throw new Error("ADMIN_SESSION_SECRET must contain at least 32 bytes.");
  }
  return secret;
}

export function assertAdminSessionConfiguration(): void {
  sessionSecret();
}

function signature(payload: string): string {
  return createHmac("sha256", sessionSecret()).update(payload).digest("base64url");
}

export function createAdminSession(adminId: string): {
  value: string;
  maxAge: number;
} {
  const payload = Buffer.from(
    JSON.stringify({
      adminId,
      expiresAt: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS,
      nonce: randomBytes(16).toString("base64url"),
    }),
  ).toString("base64url");
  return { value: `${payload}.${signature(payload)}`, maxAge: SESSION_TTL_SECONDS };
}

export function readAdminSession(request: NextRequest): AdminSession | null {
  const value = request.cookies.get(COOKIE_NAME)?.value;
  return readAdminSessionValue(value);
}

export function readAdminSessionValue(value: string | undefined): AdminSession | null {
  if (!value) return null;

  const [payload, suppliedSignature, extra] = value.split(".");
  if (!payload || !suppliedSignature || extra) return null;

  const expected = Buffer.from(signature(payload));
  const supplied = Buffer.from(suppliedSignature);
  if (expected.length !== supplied.length || !timingSafeEqual(expected, supplied)) {
    return null;
  }

  try {
    const session = JSON.parse(
      Buffer.from(payload, "base64url").toString("utf8"),
    ) as AdminSession;
    if (
      typeof session.adminId !== "string" ||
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

export function requireAdminSession(request: NextRequest): AdminSession {
  const session = readAdminSession(request);
  if (!session) throw new HttpError("Admin authentication required.", 401);
  return session;
}

export const adminSessionCookie = {
  name: COOKIE_NAME,
  options: {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict" as const,
    path: "/",
  },
};
