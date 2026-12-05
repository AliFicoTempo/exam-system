import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { errorResponse, readJson } from "@/lib/http";
import { pool } from "@/lib/db/pool";
import { withTransaction } from "@/lib/db/transaction";
import { requireAdminSession } from "@/lib/security/admin-session";

const createTemplateSchema = z.object({
  template_name: z.string().trim().min(1).max(120),
  html_template: z.string().trim().min(1).max(500_000),
  css_template: z.string().max(200_000),
}).strict();

export async function GET(request: NextRequest) {
  try {
    requireAdminSession(request);
    const result = await pool.query<{
      template_id: string;
      version_number: number;
      template_name: string;
      template_status: string;
      html_template: string;
      css_template: string;
      created_at: Date;
      published_at: Date | null;
    }>(
      `SELECT template_id, version_number, template_name, template_status,
              html_template, css_template,
              created_at, published_at
       FROM db_pdf_templates
       ORDER BY version_number DESC`,
    );
    return NextResponse.json({ templates: result.rows });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = requireAdminSession(request);
    const data = createTemplateSchema.parse(await readJson(request));
    const template = await withTransaction(async (client) => {
      await client.query("LOCK TABLE db_pdf_templates IN EXCLUSIVE MODE");
      const created = await client.query<{
        template_id: string;
        version_number: number;
        template_name: string;
        template_status: string;
      }>(
        `INSERT INTO db_pdf_templates (
           version_number, template_name, html_template, css_template, created_by
         )
         SELECT COALESCE(MAX(version_number), 0) + 1, $1, $2, $3, $4
         FROM db_pdf_templates
         RETURNING template_id, version_number, template_name, template_status`,
        [
          data.template_name,
          data.html_template,
          data.css_template,
          session.adminId,
        ],
      );
      return created.rows[0];
    });
    return NextResponse.json({ template }, { status: 201 });
  } catch (error) {
    return errorResponse(error);
  }
}
