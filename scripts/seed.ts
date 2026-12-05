import "dotenv/config";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { withTransaction } from "../src/lib/db/transaction";
import { hashPassword } from "../src/lib/security/password";
import { pool } from "../src/lib/db/pool";

const seedFiles = [
  "001_areas.sql",
  "002_categories_subcats.sql",
  "003_question_types.sql",
  "004_default_pdf_template.sql",
];

async function main(): Promise<void> {
  const username = process.env.ADMIN_USERNAME;
  const password = process.env.ADMIN_INITIAL_PASSWORD;
  if (!username || !password) {
    throw new Error("ADMIN_USERNAME and ADMIN_INITIAL_PASSWORD must be configured.");
  }

  const passwordHash = await hashPassword(password);
  await withTransaction(async (client) => {
    for (const fileName of seedFiles) {
      const sql = await readFile(
        resolve(process.cwd(), "src/database/seeds", fileName),
        "utf8",
      );
      await client.query(sql);
    }

    await client.query(
      `INSERT INTO db_admin (username, password_hash)
       VALUES ($1, $2)
       ON CONFLICT (username)
       DO UPDATE SET password_hash = EXCLUDED.password_hash`,
      [username, passwordHash],
    );
  });
  console.info("Reference data and Argon2id administrator seed completed.");
}

main().finally(() => pool.end());
