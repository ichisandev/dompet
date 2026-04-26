import { PrismaClient } from '@prisma/client';
export const prisma = new PrismaClient();

// Enable WAL mode for concurrent reads
prisma.$executeRawUnsafe('PRAGMA journal_mode=WAL').catch(() => {});
