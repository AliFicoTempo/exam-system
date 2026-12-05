import { pool } from "@/lib/db/pool";
import { HttpError } from "@/lib/http";
import { z } from "zod";

export async function listCategories(): Promise<unknown[]> {
  const result = await pool.query(
    `SELECT c.category_id, c.category_name, c.description,
            COALESCE(
              jsonb_agg(
                jsonb_build_object(
                  'subcat_id', s.subcat_id,
                  'subcat_name', s.subcat_name,
                  'description', s.description
                ) ORDER BY s.subcat_id
              ) FILTER (WHERE s.subcat_id IS NOT NULL),
              '[]'::jsonb
            ) AS subcategories
     FROM db_category c
     LEFT JOIN db_subcat s ON s.category_id = c.category_id
     GROUP BY c.category_id
     ORDER BY c.category_id`,
  );
  return result.rows;
}

const categoryInput = z.object({
  kind: z.literal("category"),
  category_id: z.string().trim().min(1).max(6),
  category_name: z.string().trim().min(1).max(120),
  description: z.string().nullable().optional(),
});
const subcategoryInput = z.object({
  kind: z.literal("subcategory"),
  subcat_id: z.string().trim().min(1).max(8),
  category_id: z.string().trim().min(1).max(6),
  subcat_name: z.string().trim().min(1).max(120),
  description: z.string().nullable().optional(),
});

export async function createTaxonomyItem(input: unknown): Promise<void> {
  const discriminator = z.object({ kind: z.string() }).parse(input);
  if (discriminator.kind === "category") {
    const data = categoryInput.parse(input);
    await pool.query(
      `INSERT INTO db_category (category_id, category_name, description)
       VALUES ($1, $2, $3)`,
      [data.category_id, data.category_name, data.description ?? null],
    );
    return;
  }
  if (discriminator.kind === "subcategory") {
    const data = subcategoryInput.parse(input);
    await pool.query(
      `INSERT INTO db_subcat (subcat_id, category_id, subcat_name, description)
       VALUES ($1, $2, $3, $4)`,
      [data.subcat_id, data.category_id, data.subcat_name, data.description ?? null],
    );
    return;
  }
  throw new HttpError("kind must be category or subcategory.", 400);
}

export async function updateTaxonomyItem(input: unknown): Promise<void> {
  const discriminator = z.object({ kind: z.string() }).parse(input);
  if (discriminator.kind === "category") {
    const data = categoryInput.parse(input);
    const result = await pool.query(
      `UPDATE db_category
       SET category_name = $1, description = $2
       WHERE category_id = $3
       RETURNING category_id`,
      [data.category_name, data.description ?? null, data.category_id],
    );
    if (result.rowCount !== 1) throw new HttpError("Kategori tidak ditemukan.", 404);
    return;
  }
  if (discriminator.kind === "subcategory") {
    const data = subcategoryInput.parse(input);
    const result = await pool.query(
      `UPDATE db_subcat
       SET category_id = $1, subcat_name = $2, description = $3
       WHERE subcat_id = $4
       RETURNING subcat_id`,
      [data.category_id, data.subcat_name, data.description ?? null, data.subcat_id],
    );
    if (result.rowCount !== 1) throw new HttpError("Subkategori tidak ditemukan.", 404);
    return;
  }
  throw new HttpError("kind must be category or subcategory.", 400);
}
