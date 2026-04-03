/**
 * Integration tests — Role-Based Access Control (RBAC)
 * Verifies that role enforcement is applied correctly across all protected routes.
 */
import request from 'supertest';
import app from '../../src/app';
import { prisma, resetDb, makeToken, createRecord } from '../helpers';

let adminToken: string;
let analystToken: string;
let viewerToken: string;
let adminId: string;

beforeAll(async () => {
  const { admin, analyst, viewer } = await resetDb();
  adminId = admin.id;
  adminToken = makeToken(admin.id, admin.email, admin.role);
  analystToken = makeToken(analyst.id, analyst.email, analyst.role);
  viewerToken = makeToken(viewer.id, viewer.email, viewer.role);
});

afterAll(async () => {
  await prisma.$disconnect();
});

// ─────────────────────────────────────────────────────────────
// User management — Admin only
// ─────────────────────────────────────────────────────────────
describe('Users routes — Admin only', () => {
  it('Admin can list users', async () => {
    const res = await request(app)
      .get('/api/users')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
  });

  it('Analyst is blocked from listing users (403)', async () => {
    const res = await request(app)
      .get('/api/users')
      .set('Authorization', `Bearer ${analystToken}`);
    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);
  });

  it('Viewer is blocked from listing users (403)', async () => {
    const res = await request(app)
      .get('/api/users')
      .set('Authorization', `Bearer ${viewerToken}`);
    expect(res.status).toBe(403);
  });

  it('Unauthenticated request is blocked (401)', async () => {
    const res = await request(app).get('/api/users');
    expect(res.status).toBe(401);
  });
});

// ─────────────────────────────────────────────────────────────
// Records — create/update/delete is Admin only
// ─────────────────────────────────────────────────────────────
describe('Records write routes — Admin only', () => {
  const validRecord = {
    amount: 1000,
    type: 'INCOME',
    category: 'RBAC Test',
    date: new Date().toISOString(),
  };

  it('Admin can create a record', async () => {
    const res = await request(app)
      .post('/api/records')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(validRecord);
    expect(res.status).toBe(201);
  });

  it('Analyst cannot create a record (403)', async () => {
    const res = await request(app)
      .post('/api/records')
      .set('Authorization', `Bearer ${analystToken}`)
      .send(validRecord);
    expect(res.status).toBe(403);
  });

  it('Viewer cannot create a record (403)', async () => {
    const res = await request(app)
      .post('/api/records')
      .set('Authorization', `Bearer ${viewerToken}`)
      .send(validRecord);
    expect(res.status).toBe(403);
  });

  it('Admin can update a record', async () => {
    const record = await createRecord(adminId);
    const res = await request(app)
      .patch(`/api/records/${record.id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ amount: 9999 });
    expect(res.status).toBe(200);
    expect(res.body.data.amount).toBe(9999);
  });

  it('Analyst cannot update a record (403)', async () => {
    const record = await createRecord(adminId);
    const res = await request(app)
      .patch(`/api/records/${record.id}`)
      .set('Authorization', `Bearer ${analystToken}`)
      .send({ amount: 1 });
    expect(res.status).toBe(403);
  });

  it('Admin can soft-delete a record', async () => {
    const record = await createRecord(adminId);
    const res = await request(app)
      .delete(`/api/records/${record.id}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
  });

  it('Viewer cannot delete a record (403)', async () => {
    const record = await createRecord(adminId);
    const res = await request(app)
      .delete(`/api/records/${record.id}`)
      .set('Authorization', `Bearer ${viewerToken}`);
    expect(res.status).toBe(403);
  });
});

// ─────────────────────────────────────────────────────────────
// Records — read is allowed for all authenticated roles
// ─────────────────────────────────────────────────────────────
describe('Records read routes — all authenticated users', () => {
  it('Viewer can list records', async () => {
    const res = await request(app)
      .get('/api/records')
      .set('Authorization', `Bearer ${viewerToken}`);
    expect(res.status).toBe(200);
  });

  it('Analyst can list records', async () => {
    const res = await request(app)
      .get('/api/records')
      .set('Authorization', `Bearer ${analystToken}`);
    expect(res.status).toBe(200);
  });
});

// ─────────────────────────────────────────────────────────────
// Dashboard — summary/by-category/trends are Analyst + Admin only
// ─────────────────────────────────────────────────────────────
describe('Dashboard analytics routes — Analyst + Admin only', () => {
  it('Analyst can access summary', async () => {
    const res = await request(app)
      .get('/api/dashboard/summary')
      .set('Authorization', `Bearer ${analystToken}`);
    expect(res.status).toBe(200);
  });

  it('Admin can access summary', async () => {
    const res = await request(app)
      .get('/api/dashboard/summary')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
  });

  it('Viewer is blocked from summary (403)', async () => {
    const res = await request(app)
      .get('/api/dashboard/summary')
      .set('Authorization', `Bearer ${viewerToken}`);
    expect(res.status).toBe(403);
  });

  it('Viewer is blocked from by-category (403)', async () => {
    const res = await request(app)
      .get('/api/dashboard/by-category')
      .set('Authorization', `Bearer ${viewerToken}`);
    expect(res.status).toBe(403);
  });

  it('Viewer is blocked from trends (403)', async () => {
    const res = await request(app)
      .get('/api/dashboard/trends')
      .set('Authorization', `Bearer ${viewerToken}`);
    expect(res.status).toBe(403);
  });

  it('Viewer CAN access recent activity', async () => {
    const res = await request(app)
      .get('/api/dashboard/recent')
      .set('Authorization', `Bearer ${viewerToken}`);
    expect(res.status).toBe(200);
  });
});
