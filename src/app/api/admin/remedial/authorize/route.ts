import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { errorResponse, readJson } from "@/lib/http";
import { requireAdminSession } from "@/lib/security/admin-session";
import { authorizeRemedial } from "@/modules/exams/remedial.service";

const authorizationSchema = z.object({
  previous_attempt_id: z.string().uuid(),
  reason: z.string().trim().min(1).max(2000),
});

export async function POST(request: NextRequest) {
  try {
    const admin = requireAdminSession(request);
    const body = authorizationSchema.parse(await readJson(request));
    const authorization = await authorizeRemedial(
      body.previous_attempt_id,
      admin.adminId,
      body.reason,
    );
    const requestOrigin = new URL(request.url).origin;
    const configuredBaseUrl = process.env.APP_BASE_URL?.trim();
    const configuredUrl = configuredBaseUrl ? new URL(configuredBaseUrl) : null;
    const isLocalhost = configuredUrl
      ? ["localhost", "127.0.0.1", "::1", "[::1]"].includes(configuredUrl.hostname)
      : false;
    const baseUrl = configuredUrl && !isLocalhost
      ? configuredUrl.toString().replace(/\/+$/, "")
      : requestOrigin;
    const link = `${baseUrl}/remedial/${authorization.token}`;
    return NextResponse.json(
      { authorization_id: authorization.authorizationId, expires_at: authorization.expiresAt, link },
      { status: 201 },
    );
  } catch (error) {
    return errorResponse(error);
  }
}
