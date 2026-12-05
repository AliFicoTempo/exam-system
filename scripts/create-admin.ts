import "dotenv/config";
import { hashPassword } from "../src/lib/security/password";
import { pool } from "../src/lib/db/pool";

async function main(): Promise<void> {
  const username = process.env.ADMIN_USERNAME;
  const password = process.env.ADMIN_INITIAL_PASSWORD;

  if (!username || !password) {
    throw new Error("ADMIN_USERNAME and ADMIN_INITIAL_PASSWORD must be configured.");
  }

  const passwordHash = await hashPassword(password);
  await pool.query(
    `INSERT INTO db_admin (username, password_hash)
     VALUES ($1, $2)
     ON CONFLICT (username)
     DO UPDATE SET password_hash = EXCLUDED.password_hash`,
    [username, passwordHash],
  );
  console.info(`Administrator account "${username}" is ready.`);
}

main().finally(() => pool.end());
