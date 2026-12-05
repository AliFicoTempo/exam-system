import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { errorResponse, readJson } from "@/lib/http";
import { requireAdminSession } from "@/lib/security/admin-session";
import { setQuestionStatus } from "@/modules/question-bank/question.service";

const statusSchema = z.object({ content_status: z.enum(["PUBLISHED", "ARCHIVED"]) });

interface RouteContext {
  params: Promise<{ questionId: string }>;
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  try {
    requireAdminSession(request);
    const { questionId } = await context.params;
    const body = statusSchema.parse(await readJson(request));
    await setQuestionStatus(questionId, body.content_status);
    return NextResponse.json({ updated: true, content_status: body.content_status });
  } catch (error) {
    return errorResponse(error);
  }
}
