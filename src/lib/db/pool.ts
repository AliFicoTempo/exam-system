import { Pool } from "pg";

const connectionString = process.env.DATABASE_URL;

const isNextBuild = process.env.NEXT_PHASE === "phase-production-build";
if (!connectionString && !isNextBuild) {
  throw new Error("DATABASE_URL must be configured before using PostgreSQL.");
}

const poolOptions = {
  connectionString,
  ssl: process.env.PGSSL === "true" ? { rejectUnauthorized: true } : undefined,
  max: Number.parseInt(process.env.PG_POOL_MAX ?? "10", 10),
  idleTimeoutMillis: Number.parseInt(process.env.PG_IDLE_TIMEOUT_MS ?? "30000", 10),
  connectionTimeoutMillis: Number.parseInt(
    process.env.PG_CONNECTION_TIMEOUT_MS ?? "10000",
    10,
  ),
};

export const pool = new Pool(poolOptions);

pool.on("error", (error) => {
  console.error("Unexpected idle PostgreSQL client error.", error);
});
