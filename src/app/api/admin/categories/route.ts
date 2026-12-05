import { NextRequest, NextResponse } from "next/server";
import { errorResponse, readJson } from "@/lib/http";
import { requireAdminSession } from "@/lib/security/admin-session";
import {
  createTaxonomyItem,
  listCategories,
  updateTaxonomyItem,
} from "@/modules/categories/taxonomy.service";

export async function GET(request: NextRequest) {
  try {
    requireAdminSession(request);
    return NextResponse.json({ categories: await listCategories() });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    requireAdminSession(request);
    await createTaxonomyItem(await readJson(request));
    return NextResponse.json({ created: true }, { status: 201 });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function PATCH(request: NextRequest) {
  try {
    requireAdminSession(request);
    await updateTaxonomyItem(await readJson(request));
    return NextResponse.json({ updated: true });
  } catch (error) {
    return errorResponse(error);
  }
}
