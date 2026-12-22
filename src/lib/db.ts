import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

const existing = globalForPrisma.prisma;
const isStaleClient =
  existing !== undefined &&
  (!("notificationDispatchQueue" in existing) ||
    !("pushSubscription" in existing));

export const prisma =
  (!isStaleClient ? existing : undefined) ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
