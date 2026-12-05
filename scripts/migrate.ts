import "dotenv/config";
import { readFile, readdir } from "node:fs/promises";
import { resolve } from "node:path";
import { withTransaction } from "../src/lib/db/transaction";
import { pool } from "../src/lib/db/pool";

async function main(): Promise<void> {
  const migrationDir = resolve(process.cwd(), "src/database/migrations");
  const files = (await readdir(migrationDir)).filter((file) => file.endsWith(".sql")).sort();
  if (!files.length) throw new Error("No SQL migrations found in src/database/migrations.");

  await pool.query(`CREATE TABLE IF NOT EXISTS schema_migrations (
    migration_name text PRIMARY KEY,
    applied_at timestamptz NOT NULL DEFAULT now()
  )`);

  for (const file of files) {
    await withTransaction(async (client) => {
      // Serialize runners so two deploy processes cannot apply the same file concurrently.
      await client.query("SELECT pg_advisory_xact_lock(hashtext('exam-system-migrations'))");
      const applied = await client.query(
        "SELECT 1 FROM schema_migrations WHERE migration_name = $1",
        [file],
      );
      if (applied.rowCount) return;
      const sql = await readFile(resolve(migrationDir, file), "utf8");
      await client.query(sql);
      await client.query("INSERT INTO schema_migrations (migration_name) VALUES ($1)", [file]);
      console.info(`Applied ${file}.`);
    });
  }
}

main().finally(() => pool.end());
