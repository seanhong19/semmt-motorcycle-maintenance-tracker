import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';

/*
 * Prisma 7 requires a driver adapter — `new PrismaClient()` with no options
 * throws PrismaClientInitializationError. For PostgreSQL that means
 * @prisma/adapter-pg wrapping the connection string.
 *
 * Single shared instance: creating a PrismaClient per request exhausts the
 * connection pool. `--watch` reloads the module on every save, so the instance
 * is cached on globalThis to avoid leaking a pool per reload in development.
 */
const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error(
    'DATABASE_URL is not set. Run the server from server/ so dotenv finds server/.env.',
  );
}

const globalForPrisma = globalThis;

export const prisma =
  globalForPrisma.__semmtPrisma ??
  new PrismaClient({ adapter: new PrismaPg({ connectionString }) });

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.__semmtPrisma = prisma;
}

export default prisma;
