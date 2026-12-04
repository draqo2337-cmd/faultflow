import { PrismaClient } from "@prisma/client";

/**
 * Prisma singleton. Server-only module: never import it from a Client Component.
 * Keeping one client per process avoids exhausting connections during Next.js
 * development hot reloads. The URL is read from the server environment only.
 */
const globalForPrisma = globalThis as unknown as { faultflowPrisma?: PrismaClient };

export const db: PrismaClient =
  globalForPrisma.faultflowPrisma ??
  new PrismaClient({
    datasources: process.env.DATABASE_URL
      ? { db: { url: process.env.DATABASE_URL } }
      : undefined,
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.faultflowPrisma = db;
}
