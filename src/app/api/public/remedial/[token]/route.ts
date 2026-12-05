import { NextResponse } from "next/server";
import { errorResponse } from "@/lib/http";
import { getRemedialLink } from "@/modules/exams/remedial.service";

interface RouteContext {
  params: Promise<{ token: string }>;
}

export async function GET(_request: Request, context: RouteContext) {
  try {
    const { token } = await context.params;
    return NextResponse.json(await getRemedialLink(token), {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch (error) {
    return errorResponse(error);
  }
}
