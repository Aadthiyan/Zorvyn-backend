/**
 * Integration tests — Financial Records CRUD + filtering
 * POST /api/records
 * GET  /api/records
 * GET  /api/records/:id
 * PUT  /api/records/:id
 * DELETE /api/records/:id
 */
import request from 'supertest';
import app from '../../src/app';
import { prisma, resetDb, makeToken, createRecord } from '../helpers';

let adminToken: string;
let viewerToken: string;
let adminId: string;

beforeAll(async () => {
  const { admin, viewer } = await resetDb();
  adminId = admin.id;
  adminToken = makeToken(admin.id, admin.email, admin.role);
  viewerToken = makeToken(viewer.id, viewer.email, viewer.role);

  // Seed a few records for list/filter tests
  await createRecord(adminId, { type: 'INCOME', category: 'Salary', amount: 80000, date: new Date() });
  await createRecord(adminId, { type: 'EXPENSE', category: 'Rent', amount: 20000, date: new Date() });
  await createRecord(adminId, { type: 'INCOME', category: 'Freelance', amount: 5000, date: new Date() });
});

afterAll(async () => {
  await prisma.$disconnect();
});

// ─────────────────────────────────────────────────────────────
// GET /api/records — list with filters
// ─────────────────────────────────────────────────────────────
describe('GET /api/records', () => {
  it('returns paginated list of records', async () => {
    const res = await request(app)
      .get('/api/records')
      .set('Authorization', `Bearer ${viewerToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data)).toBe(true);
    expect(res.body.pagination).toBeDefined();
    expect(res.body.pagination.total).toBeGreaterThanOrEqual(3);
  });

  it('filters by type=INCOME', async () => {
    const res = await request(app)
      .get('/api/records?type=INCOME')
      .set('Authorization', `Bearer ${viewerToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data.every((r: { type: string }) => r.type === 'INCOME')).toBe(true);
  });

  it('filters by type=EXPENSE', async () => {
    const res = await request(app)
      .get('/api/records?type=EXPENSE')
      .set('Authorization', `Bearer ${viewerToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data.every((r: { type: string }) => r.type === 'EXPENSE')).toBe(true);
  });

  it('filters by category', async () => {
    const res = await request(app)
      .get('/api/records?category=Salary')
      .set('Authorization', `Bearer ${viewerToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data.every((r: { category: string }) => r.category === 'Salary')).toBe(true);
  });

  it('search finds records by description keyword', async () => {
    await createRecord(adminId, { description: 'Annual bonus payment' });

    const res = await request(app)
      .get('/api/records?search=bonus')
      .set('Authorization', `Bearer ${viewerToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data.length).toBeGreaterThan(0);
  });

  it('respects pagination (limit=1)', async () => {
    const res = await request(app)
      .get('/api/records?limit=1&page=1')
      .set('Authorization', `Bearer ${viewerToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data.length).toBe(1);
    expect(res.body.pagination.limit).toBe(1);
  });

  it('returns 401 for unauthenticated request', async () => {
    const res = await request(app).get('/api/records');
    expect(res.status).toBe(401);
  });

  it('returns 422 for invalid type filter', async () => {
    const res = await request(app)
      .get('/api/records?type=INVALID')
      .set('Authorization', `Bearer ${viewerToken}`);
    expect(res.status).toBe(422);
  });
});

// ─────────────────────────────────────────────────────────────
// GET /api/records/:id
// ─────────────────────────────────────────────────────────────
describe('GET /api/records/:id', () => {
  it('returns a single record by ID', async () => {
    const record = await createRecord(adminId, { description: 'Get-by-id test' });

    const res = await request(app)
      .get(`/api/records/${record.id}`)
      .set('Authorization', `Bearer ${viewerToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data.id).toBe(record.id);
  });

  it('returns 404 for a non-existent ID', async () => {
    const res = await request(app)
      .get('/api/records/nonexistent-record-id')
      .set('Authorization', `Bearer ${viewerToken}`);
    expect(res.status).toBe(404);
  });
});

// ─────────────────────────────────────────────────────────────
// POST /api/records
// ─────────────────────────────────────────────────────────────
describe('POST /api/records', () => {
  it('admin creates a record and returns 201', async () => {
    const res = await request(app)
      .post('/api/records')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        amount: 12000,
        type: 'EXPENSE',
        category: 'Equipment',
        date: new Date().toISOString(),
        description: 'Laptop purchase',
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.amount).toBe(12000);
    expect(res.body.data.createdBy).toBeDefined();
  });

  it('returns 422 when amount is missing', async () => {
    const res = await request(app)
      .post('/api/records')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ type: 'INCOME', category: 'Test', date: new Date().toISOString() });
    expect(res.status).toBe(422);
  });

  it('returns 422 when amount is negative', async () => {
    const res = await request(app)
      .post('/api/records')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ amount: -100, type: 'INCOME', category: 'Test', date: new Date().toISOString() });
    expect(res.status).toBe(422);
  });

  it('returns 422 for invalid type', async () => {
    const res = await request(app)
      .post('/api/records')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ amount: 100, type: 'TRANSFER', category: 'Test', date: new Date().toISOString() });
    expect(res.status).toBe(422);
  });

  it('returns 422 for invalid date format', async () => {
    const res = await request(app)
      .post('/api/records')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ amount: 100, type: 'INCOME', category: 'Test', date: '01-01-2024' });
    expect(res.status).toBe(422);
  });
});

// ─────────────────────────────────────────────────────────────
// PUT /api/records/:id
// ─────────────────────────────────────────────────────────────
describe('PUT /api/records/:id', () => {
  it('admin can update any field partially', async () => {
    const record = await createRecord(adminId, { amount: 1000, description: 'Old desc' });

    const res = await request(app)
      .patch(`/api/records/${record.id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ amount: 9999, description: 'Updated desc' });

    expect(res.status).toBe(200);
    expect(res.body.data.amount).toBe(9999);
    expect(res.body.data.description).toBe('Updated desc');
  });

  it('returns 404 when record does not exist', async () => {
    const res = await request(app)
      .patch('/api/records/does-not-exist')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ amount: 1 });
    expect(res.status).toBe(404);
  });
});

// ─────────────────────────────────────────────────────────────
// DELETE /api/records/:id (soft delete)
// ─────────────────────────────────────────────────────────────
describe('DELETE /api/records/:id', () => {
  it('admin soft-deletes a record — it cannot be retrieved afterwards', async () => {
    const record = await createRecord(adminId, { description: 'To be deleted' });

    const deleteRes = await request(app)
      .delete(`/api/records/${record.id}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(deleteRes.status).toBe(200);

    // Soft-deleted records should return 404 on subsequent GET
    const getRes = await request(app)
      .get(`/api/records/${record.id}`)
      .set('Authorization', `Bearer ${viewerToken}`);
    expect(getRes.status).toBe(404);
  });

  it('returns 404 when trying to delete a non-existent record', async () => {
    const res = await request(app)
      .delete('/api/records/nonexistent')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(404);
  });
});
