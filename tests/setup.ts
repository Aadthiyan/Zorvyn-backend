/**
 * Jest global setup file.
 * Points DATABASE_URL to an isolated in-memory SQLite test DB so tests
 * never touch the development database.
 */
process.env.DATABASE_URL = 'file:./tests/test.db';
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-jwt-secret-for-tests-only';
process.env.JWT_EXPIRES_IN = '1h';
