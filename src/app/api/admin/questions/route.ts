import { NextRequest, NextResponse } from "next/server";
import { errorResponse, readJson } from "@/lib/http";
import { requireAdminSession } from "@/lib/security/admin-session";
import {
  createQuestion,
  listQuestions,
} from "@/modules/question-bank/question.service";

export async function GET(request: NextRequest) {
  try {
    requireAdminSession(request);
    return NextResponse.json({ questions: await listQuestions() });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    requireAdminSession(request);
    await createQuestion(await readJson(request));
    return NextResponse.json({ created: true }, { status: 201 });
  } catch (error) {
    return errorResponse(error);
  }
}
