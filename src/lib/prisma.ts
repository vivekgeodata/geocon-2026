import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

const existing = globalForPrisma.prisma;
const hasCurrentModels =
  Boolean(existing) &&
  "rateLimit" in (existing as object) &&
  "passwordResetToken" in (existing as object);

export const prisma = hasCurrentModels
  ? existing!
  : new PrismaClient({
      log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
    });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
