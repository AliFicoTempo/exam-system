import {
  createHash,
  createHmac,
  randomBytes,
  timingSafeEqual,
} from "node:crypto";

export function createRandomToken(): string {
  return randomBytes(32).toString("base64url");
}

export function hashToken(token: string): string {
  return sha256(token);
}

export function sha256(value: string | Buffer): string {
  return createHash("sha256").update(value).digest("hex");
}

export function signRemedialToken(
  authorizationId: string,
  expiresAt: Date,
): string {
  const secret = process.env.REMEDIAL_TOKEN_SECRET;
  if (!secret || Buffer.byteLength(secret) < 32) {
    throw new Error("REMEDIAL_TOKEN_SECRET must contain at least 32 bytes.");
  }

  const payload = `${authorizationId}.${expiresAt.getTime()}.${createRandomToken()}`;
  const signature = createHmac("sha256", secret).update(payload).digest("base64url");
  return Buffer.from(`${payload}.${signature}`).toString("base64url");
}

export function assertRemedialTokenConfiguration(): void {
  const secret = process.env.REMEDIAL_TOKEN_SECRET;
  if (!secret || Buffer.byteLength(secret) < 32) {
    throw new Error("REMEDIAL_TOKEN_SECRET must contain at least 32 bytes.");
  }
}

export function verifyRemedialToken(token: string): {
  authorizationId: string;
  expiresAt: number;
} | null {
  const secret = process.env.REMEDIAL_TOKEN_SECRET;
  if (!secret || Buffer.byteLength(secret) < 32) {
    throw new Error("REMEDIAL_TOKEN_SECRET must contain at least 32 bytes.");
  }

  try {
    const tokenBytes = Buffer.from(token, "base64url");
    if (tokenBytes.toString("base64url") !== token) return null;
    const decoded = tokenBytes.toString("utf8");
    const parts = decoded.split(".");
    if (parts.length !== 4) return null;
    const [authorizationId, expiry, nonce, suppliedSignature] = parts;
    if (
      !/^[0-9a-f-]{36}$/i.test(authorizationId) ||
      !/^\d{13}$/.test(expiry) ||
      !/^[A-Za-z0-9_-]{43}$/.test(nonce)
    ) {
      return null;
    }
    const payload = `${authorizationId}.${expiry}.${nonce}`;
    const expected = createHmac("sha256", secret).update(payload).digest();
    const supplied = Buffer.from(suppliedSignature, "base64url");
    if (expected.length !== supplied.length || !timingSafeEqual(expected, supplied)) {
      return null;
    }
    const expiresAt = Number(expiry);
    if (!Number.isSafeInteger(expiresAt) || expiresAt <= Date.now()) {
      return null;
    }
    return { authorizationId, expiresAt };
  } catch {
    return null;
  }
}

export function signVerificationCode(resultId: string): string {
  const secret = process.env.PDF_VERIFICATION_HMAC_SECRET;
  if (!secret) {
    throw new Error("PDF_VERIFICATION_HMAC_SECRET is not configured.");
  }

  return createHmac("sha256", secret)
    .update(resultId)
    .digest("hex")
    .slice(0, 12)
    .toUpperCase();
}

export function verifyVerificationCode(resultId: string, candidate: string): boolean {
  const expected = Buffer.from(signVerificationCode(resultId));
  const supplied = Buffer.from(candidate.toUpperCase());
  return expected.length === supplied.length && timingSafeEqual(expected, supplied);
}

export function validateUnlockCode(candidate: string): boolean {
  const expectedHash = process.env.IT_UNLOCK_CODE_SHA256;
  if (!expectedHash || !/^[a-f0-9]{64}$/i.test(expectedHash)) {
    throw new Error("IT_UNLOCK_CODE_SHA256 must contain a SHA-256 hex digest.");
  }

  const candidateHash = Buffer.from(sha256(candidate), "hex");
  const configuredHash = Buffer.from(expectedHash, "hex");
  return timingSafeEqual(candidateHash, configuredHash);
}
