import { NextRequest, NextResponse } from "next/server";
import { errorResponse, HttpError } from "@/lib/http";
import { requireAdminSession } from "@/lib/security/admin-session";
import { uploadQuestionImage } from "@/lib/cloudinary/client";

export async function POST(request: NextRequest) {
  try {
    requireAdminSession(request);
    const formData = await request.formData();
    const file = formData.get("file");
    if (!(file instanceof File)) throw new HttpError("Image file is required.", 400);
    const url = await uploadQuestionImage(file);
    return NextResponse.json({ url }, { status: 201 });
  } catch (error) {
    return errorResponse(error);
  }
}
