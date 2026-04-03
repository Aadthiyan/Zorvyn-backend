/**
 * Jest globalSetup — runs once before all test suites.
 * Pushes the Prisma schema to the isolated test database
 * so tables exist before any test tries to use them.
 */
import { execSync } from 'child_process';
import path from 'path';

export default async function globalSetup() {
  process.env.DATABASE_URL = 'file:./tests/test.db';

  // prisma db push --force-reset creates/resets the schema without needing migrations
  execSync('npx prisma db push --force-reset --skip-generate', {
    env: { ...process.env, DATABASE_URL: 'file:./tests/test.db' },
    cwd: path.resolve(__dirname, '..'),
    stdio: 'pipe',
  });
}
