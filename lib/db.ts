import { PrismaClient } from "@prisma/client";

// One client per process; reused across hot reloads in development.
const g = globalThis as unknown as { __healtalkPrisma?: PrismaClient };
export const prisma = g.__healtalkPrisma ?? new PrismaClient();
g.__healtalkPrisma = prisma;
