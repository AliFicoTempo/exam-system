import { escapeHtml } from "@/lib/security/html-escape";

const OFFICIAL_PLACEHOLDERS = new Set([
  "participant_id",
  "attempt_number",
  "nama_lengkap",
  "nik_ktp",
  "tempat_lahir",
  "tanggal_lahir",
  "phone",
  "email",
  "alamat_lengkap",
  "QUESTION_ANSWER_DETAILS",
  "ai_analysis_status_class",
  "ai_analysis_status_label",
  "completed_at",
  "final_score",
  "status_class",
  "status_result",
  "SUBCATEGORY_CHART_ROWS",
  "CATEGORY_CHART_COLUMNS",
  "DISC_AREA_CHART",
  "dominance",
  "influence",
  "steadiness",
  "conscientiousness",
  "disc_left_pct",
  "disc_right_pct",
  "disc_top_pct",
  "disc_bottom_pct",
  "ai_disc_summary",
  "ai_disc_pros_html",
  "ai_disc_cons_html",
  "ai_strength_tagline",
  "ai_strength_text",
  "ai_weakness_tagline",
  "ai_weakness_text",
  "ai_development_tagline",
  "ai_development_text",
  "logo_perusahaan",
  "verification_url",
  "verification_link",
  "verification_code",
  "created_at",
  "CSS_TEMPLATE",
]);
const TRUSTED_HTML_PLACEHOLDERS = new Set([
  "CATEGORY_CHART_COLUMNS",
  "SUBCATEGORY_CHART_ROWS",
  "DISC_AREA_CHART",
  "QUESTION_ANSWER_DETAILS",
  "ai_disc_pros_html",
  "ai_disc_cons_html",
  "CSS_TEMPLATE",
]);

export type PlaceholderValues = Record<string, string | number | null | undefined>;
export type TrustedHtmlFragments = Record<string, string>;

export function renderPlaceholders(
  htmlTemplate: string,
  values: PlaceholderValues,
  trustedFragments: TrustedHtmlFragments = {},
): string {
  const rendered = htmlTemplate.replace(
    /\{\{\s*([A-Za-z0-9_]+)\s*\}\}/g,
    (placeholder, key: string) => {
      if (!OFFICIAL_PLACEHOLDERS.has(key)) {
        throw new Error(`Unknown PDF template placeholder: ${placeholder}`);
      }

      if (Object.prototype.hasOwnProperty.call(trustedFragments, key)) {
        if (!TRUSTED_HTML_PLACEHOLDERS.has(key)) {
          throw new Error(`HTML fragments are not allowed for placeholder: ${key}`);
        }
        return trustedFragments[key];
      }

      const value = values[key];
      if (value === undefined || value === null) {
        throw new Error(`Missing PDF template value: ${key}`);
      }
      return escapeHtml(String(value));
    },
  );

  const unresolved = rendered.match(/\{\{[\s\S]*?\}\}/);
  if (unresolved) {
    throw new Error(`Unresolved PDF template placeholder: ${unresolved[0]}`);
  }
  return rendered;
}
