import { PrismaClient } from '@prisma/client';
import { env } from './env.js';

const globalForPrisma = globalThis;

/** @type {PrismaClient} */
export const prisma =
  globalForPrisma.__cafeflowPrisma ??
  new PrismaClient({
    log: env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error'],
    transactionOptions: {
      maxWait: 10000,
      timeout: 20000,
    },
  });

if (env.NODE_ENV !== 'production') {
  globalForPrisma.__cafeflowPrisma = prisma;
}
