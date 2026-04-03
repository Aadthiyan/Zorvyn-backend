import type { Config } from 'jest';

const config: Config = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  roots: ['<rootDir>/tests'],
  testMatch: ['**/*.test.ts'],
  moduleFileExtensions: ['ts', 'js', 'json'],
  clearMocks: true,
  // Runs once before all suites: pushes Prisma schema to test.db
  globalSetup: '<rootDir>/tests/globalSetup.ts',
  // Sets env vars before each test file is loaded
  setupFiles: ['<rootDir>/tests/setup.ts'],
};

export default config;
