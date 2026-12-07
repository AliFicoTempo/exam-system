import { NextRequest, NextResponse } from "next/server";
import { errorResponse, HttpError } from "@/lib/http";
import { requireAdminSession } from "@/lib/security/admin-session";
import { getAdminAttemptDetails } from "@/modules/results/result.service";

interface RouteContext {
  params: Promise<{ attemptId: string }>;
}

export async function GET(request: NextRequest, context: RouteContext) {
  try {
    requireAdminSession(request);
    const { attemptId } = await context.params;
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(attemptId)) {
      throw new HttpError("ID percobaan tidak valid.", 400);
    }

    const details = await getAdminAttemptDetails(attemptId);
    return NextResponse.json(details, {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch (error) {
    return errorResponse(error);
  }
}
