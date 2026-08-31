import { PrismaClient } from "@prisma/client";

const PRISMA_CLIENT_VERSION = "dynamic-categories-v1";

const globalForPrisma = globalThis as unknown as {
  prisma?: PrismaClient;
  prismaClientVersion?: string;
};

function createPrismaClient() {
  return new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });
}

function hasActivityDelegates(client: PrismaClient): boolean {
  return typeof (client as { favorite?: unknown }).favorite === "object"
    && typeof (client as { unlock?: unknown }).unlock === "object";
}

function getPrismaClient(): PrismaClient {
  const cached = globalForPrisma.prisma;
  if (
    cached
    && globalForPrisma.prismaClientVersion === PRISMA_CLIENT_VERSION
    && hasActivityDelegates(cached)
  ) {
    return cached;
  }

  const client = createPrismaClient();
  if (process.env.NODE_ENV !== "production") {
    globalForPrisma.prisma = client;
    globalForPrisma.prismaClientVersion = PRISMA_CLIENT_VERSION;
  }
  return client;
}

export const prisma = getPrismaClient();
