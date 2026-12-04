import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { resolve } from "node:path";

/**
 * Apply the real migrations to a dedicated SQLite file before any API test
 * imports Prisma. No development or production database is touched.
 * Invoke Prisma's JS entrypoint directly so Windows does not need a shell.
 */
export default function globalSetup(): void {
  const prismaCli = resolve(process.cwd(), "node_modules", "prisma", "build", "index.js");
  const prismaClientDir = resolve(process.cwd(), "node_modules", ".prisma", "client");
  const env = {
    ...process.env,
    DATABASE_URL: "file:./test.db",
    PRISMA_HIDE_UPDATE_MESSAGE: "1",
  };
  execFileSync(process.execPath, [prismaCli, "migrate", "deploy"], { env, stdio: "inherit" });

  // `prisma generate` rewrites the query-engine DLL, which fails with EPERM on
  // Windows while the dev server has it loaded. The client is already present
  // after `npm install` (postinstall), so regenerate only when it is missing,
  // and fail loudly if the missing client cannot be generated.
  if (existsSync(resolve(prismaClientDir, "index.js"))) {
    return;
  }
  execFileSync(process.execPath, [prismaCli, "generate"], { env, stdio: "inherit" });
}
