import { NextRequest, NextResponse } from "next/server";
import { withTransaction } from "@/lib/db/transaction";
import { errorResponse, HttpError } from "@/lib/http";
import { requireAdminSession } from "@/lib/security/admin-session";

interface RouteContext {
  params: Promise<{ templateId: string }>;
}

export async function POST(request: NextRequest, context: RouteContext) {
  try {
    const session = requireAdminSession(request);
    const { templateId } = await context.params;
    if (!/^[1-9]\d*$/.test(templateId)) {
      throw new HttpError("ID template tidak valid.", 400);
    }

    await withTransaction(async (client) => {
      const selected = await client.query<{ template_id: string }>(
        `SELECT template_id FROM db_pdf_templates
         WHERE template_id = $1 AND template_status <> 'ARCHIVED'
         FOR UPDATE`,
        [templateId],
      );
      if (!selected.rows[0]) {
        throw new HttpError("Template tidak ditemukan atau telah diarsipkan.", 404);
      }

      await client.query(
        `UPDATE db_pdf_templates
         SET template_status = 'ARCHIVED'
         WHERE template_status = 'PUBLISHED' AND template_id <> $1`,
        [templateId],
      );
      await client.query(
        `UPDATE db_pdf_templates
         SET template_status = 'PUBLISHED',
             published_at = COALESCE(published_at, NOW()),
             created_by = $2
         WHERE template_id = $1`,
        [templateId, session.adminId],
      );
    });

    return NextResponse.json({ published: true });
  } catch (error) {
    return errorResponse(error);
  }
}
