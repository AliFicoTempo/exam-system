import { NextResponse } from "next/server";
import { errorResponse, readJson } from "@/lib/http";
import { validateParticipantRegistration } from "@/modules/participants/registration.service";

export async function POST(request: Request) {
  try {
    const result = await validateParticipantRegistration(await readJson(request));
    return NextResponse.json(result, { status: result.valid ? 200 : 409 });
  } catch (error) {
    return errorResponse(error);
  }
}
