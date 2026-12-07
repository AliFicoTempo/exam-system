import { pool } from "@/lib/db/pool";
import {
  renderPlaceholders,
  type PlaceholderValues,
  type TrustedHtmlFragments,
} from "./placeholder.renderer";

export interface PublishedPdfTemplate {
  templateId: string;
  htmlTemplate: string;
  cssTemplate: string;
}

export async function getPublishedPdfTemplate(): Promise<PublishedPdfTemplate> {
  const result = await pool.query<{
    template_id: string;
    html_template: string;
    css_template: string;
  }>(
    `SELECT template_id, html_template, css_template
     FROM db_pdf_templates
     WHERE template_status = 'PUBLISHED'
     ORDER BY version_number DESC
     LIMIT 1`,
  );
  const template = result.rows[0];
  if (!template) throw new Error("No published PDF template is available.");
  return {
    templateId: template.template_id,
    htmlTemplate: template.html_template,
    cssTemplate: template.css_template,
  };
}

export function renderReportHtml(
  template: Pick<PublishedPdfTemplate, "htmlTemplate" | "cssTemplate">,
  values: PlaceholderValues,
  trustedFragments: TrustedHtmlFragments,
): string {
  const cssPlaceholder = /\{\{\s*CSS_TEMPLATE\s*\}\}/;
  let htmlTemplate = template.htmlTemplate;
  if (!cssPlaceholder.test(htmlTemplate)) {
    const styleElement = "<style>{{CSS_TEMPLATE}}</style>";
    const headClose = /<\/head\s*>/i;
    htmlTemplate = headClose.test(htmlTemplate)
      ? htmlTemplate.replace(headClose, `${styleElement}$&`)
      : `${styleElement}${htmlTemplate}`;
  }

  return renderPlaceholders(
    htmlTemplate,
    values,
    { ...trustedFragments, CSS_TEMPLATE: template.cssTemplate },
  );
}
