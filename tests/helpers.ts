/**
 * Shared test helpers: DB reset, user factories, token generation.
 */
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

export const prisma = new PrismaClient({
  datasources: { db: { url: process.env.DATABASE_URL } },
});

export const TEST_PASSWORD = 'Test@1234';

async function hashPw() {
  return bcrypt.hash(TEST_PASSWORD, 4); // low rounds for speed in tests
}

/** Wipe all rows in dependency-safe order, then re-seed 3 users. */
export async function resetDb() {
  await prisma.financialRecord.deleteMany();
  await prisma.user.deleteMany();

  const hashed = await hashPw();

  const [admin, analyst, viewer] = await Promise.all([
    prisma.user.create({
      data: { name: 'Test Admin', email: 'admin@test.com', password: hashed, role: 'ADMIN' },
    }),
    prisma.user.create({
      data: { name: 'Test Analyst', email: 'analyst@test.com', password: hashed, role: 'ANALYST' },
    }),
    prisma.user.create({
      data: { name: 'Test Viewer', email: 'viewer@test.com', password: hashed, role: 'VIEWER' },
    }),
  ]);

  return { admin, analyst, viewer };
}

/** Issue a test JWT manually (no HTTP call needed). */
export function makeToken(userId: string, email: string, role: string): string {
  return jwt.sign({ userId, email, role }, process.env.JWT_SECRET!, { expiresIn: '1h' });
}

/** Create a financial record for admin user. */
export async function createRecord(adminId: string, overrides: Record<string, unknown> = {}) {
  return prisma.financialRecord.create({
    data: {
      amount: 5000,
      type: 'INCOME',
      category: 'Test',
      date: new Date(),
      description: 'Test record',
      createdById: adminId,
      ...overrides,
    },
  });
}
