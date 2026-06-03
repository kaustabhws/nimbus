import "server-only";
import { PrismaClient } from "@prisma/client";

/**
 * PrismaClient singleton. Next.js hot-reloads modules in development, so we
 * cache the client on `globalThis` to avoid exhausting the connection pool.
 */
const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
