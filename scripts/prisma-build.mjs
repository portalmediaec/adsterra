/**
 * Prisma schema selector used by the `build` script.
 *
 * Local dev (this sandbox) uses SQLite:  DATABASE_URL=file:...  -> prisma/schema.prisma
 * Production (Vercel + Neon) uses Postgres: DATABASE_URL=postgres://... -> prisma/schema.postgres.prisma
 *
 * The correct client is generated BEFORE `next build` so Vercel builds never
 * fail with "Validation Error ... schema.prisma:10" (missing/mismatched datasource).
 */
import { execSync } from "node:child_process";

const url = process.env.DATABASE_URL || "";
const isPostgres = url.startsWith("postgres://") || url.startsWith("postgresql://");
const schema = isPostgres ? "prisma/schema.postgres.prisma" : "prisma/schema.prisma";

console.log(
  `[prisma] DATABASE_URL=${url ? "set" : "NOT SET"} -> generating client from ${schema} (${isPostgres ? "postgresql" : "sqlite"})`
);

execSync(`npx prisma generate --schema ${schema}`, { stdio: "inherit" });
