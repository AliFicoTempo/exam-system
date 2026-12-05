import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { errorResponse, readJson } from "@/lib/http";
import { requireParticipantSession } from "@/lib/security/participant-session";
import { submitAnswer } from "@/modules/exam-engine/answer-submission.service";

const answerSchema = z
  .object({
    question_index: z.number().int().nonnegative(),
    answer_id: z.string().min(1).optional(),
    essay_answer: z.string().optional(),
    skip: z.boolean().optional(),
  })
  .strict()
  .superRefine((answer, context) => {
    if (answer.skip && (answer.answer_id || answer.essay_answer)) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Soal yang dilewati tidak dapat menyertakan jawaban.",
      });
    }
    if (answer.answer_id && answer.essay_answer !== undefined) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Jawaban pilihan dan esai tidak dapat dikirim bersamaan.",
      });
    }
  });

interface RouteContext {
  params: Promise<{ attemptId: string }>;
}

export async function POST(request: NextRequest, context: RouteContext) {
  try {
    const { attemptId } = await context.params;
    const session = requireParticipantSession(request, attemptId);
    const body = answerSchema.parse(await readJson(request));
    const result = await submitAnswer(attemptId, session.participantId, body.question_index, {
      answerId: body.answer_id,
      essayAnswer: body.essay_answer,
      skip: body.skip,
    });
    return NextResponse.json(result);
  } catch (error) {
    return errorResponse(error);
  }
}
