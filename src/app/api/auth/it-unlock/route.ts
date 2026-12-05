import { NextResponse } from "next/server";
import { z } from "zod";
import { errorResponse, readJson } from "@/lib/http";
import { unlockAdminAccount } from "@/modules/authentication/admin-auth.service";

const unlockSchema = z.object({ code: z.string().min(1).max(256) });

export async function POST(request: Request) {
  try {
    const body = unlockSchema.parse(await readJson(request));
    await unlockAdminAccount(body.code);
    return NextResponse.json({ unlocked: true });
  } catch (error) {
    return errorResponse(error);
  }
}
