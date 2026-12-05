import { NextRequest, NextResponse } from "next/server";
import { errorResponse, readJson } from "@/lib/http";
import { requireAdminSession } from "@/lib/security/admin-session";
import {
  getQuestion,
  previewQuestion,
  updateQuestion,
} from "@/modules/question-bank/question.service";
import { questionSchema } from "@/lib/validators/question.schema";

interface RouteContext {
  params: Promise<{ questionId: string }>;
}

export async function GET(request: NextRequest, context: RouteContext) {
  try {
    requireAdminSession(request);
    const { questionId } = await context.params;
    return NextResponse.json({ question: await getQuestion(questionId) });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  try {
    requireAdminSession(request);
    const { questionId } = await context.params;
    const body = questionSchema.parse(await readJson(request));
    if (body.question_id !== questionId) {
      return NextResponse.json({ error: "Question ID cannot be changed." }, { status: 400 });
    }
    await updateQuestion(body);
    return NextResponse.json({ updated: true });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: NextRequest, context: RouteContext) {
  try {
    requireAdminSession(request);
    const { questionId } = await context.params;
    return NextResponse.json({ preview: await previewQuestion(questionId) });
  } catch (error) {
    return errorResponse(error);
  }
}
