import { NextResponse } from "next/server";
import { adminSessionCookie } from "@/lib/security/admin-session";

export async function POST() {
  const response = NextResponse.json({ authenticated: false });
  response.cookies.set(adminSessionCookie.name, "", {
    ...adminSessionCookie.options,
    maxAge: 0,
  });
  return response;
}

export const DELETE = POST;
