import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { errorResponse, readJson } from "@/lib/http";
import {
  adminSessionCookie,
  assertAdminSessionConfiguration,
  createAdminSession,
} from "@/lib/security/admin-session";
import { authenticateAdmin } from "@/modules/authentication/admin-auth.service";

const loginSchema = z.object({
  username: z.string().trim().min(1).max(80),
  password: z.string().min(1),
});

export async function POST(request: NextRequest) {
  try {
    const body = loginSchema.parse(await readJson(request));
    assertAdminSessionConfiguration();
    const { adminId } = await authenticateAdmin(body.username, body.password);
    const session = createAdminSession(adminId);
    const response = NextResponse.json({ authenticated: true });
    response.cookies.set(adminSessionCookie.name, session.value, {
      ...adminSessionCookie.options,
      maxAge: session.maxAge,
    });
    return response;
  } catch (error) {
    return errorResponse(error);
  }
}
