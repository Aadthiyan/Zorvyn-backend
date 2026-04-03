/**
 * Integration tests — Dashboard analytics endpoints
 * GET /api/dashboard/summary
 * GET /api/dashboard/by-category
 * GET /api/dashboard/trends
 * GET /api/dashboard/recent
 */
import request from 'supertest';
import app from '../../src/app';
import { prisma, resetDb, makeToken, createRecord } from '../helpers';

let adminToken: string;
let analystToken: string;
let adminId: string;

beforeAll(async () => {
  const { admin, analyst } = await resetDb();
  adminId = admin.id;
  adminToken = makeToken(admin.id, admin.email, admin.role);
  analystToken = makeToken(analyst.id, analyst.email, analyst.role);

  // Seed a mix of records across categories
  await createRecord(adminId, { amount: 50000, type: 'INCOME',  category: 'Salary',    date: new Date() });
  await createRecord(adminId, { amount: 10000, type: 'INCOME',  category: 'Freelance', date: new Date() });
  await createRecord(adminId, { amount: 15000, type: 'EXPENSE', category: 'Rent',      date: new Date() });
  await createRecord(adminId, { amount:  5000, type: 'EXPENSE', category: 'Food',      date: new Date() });
});

afterAll(async () => {
  await prisma.$disconnect();
});

// ─────────────────────────────────────────────────────────────
// GET /api/dashboard/summary
// ─────────────────────────────────────────────────────────────
describe('GET /api/dashboard/summary', () => {
  it('returns correct totals', async () => {
    const res = await request(app)
      .get('/api/dashboard/summary')
      .set('Authorization', `Bearer ${analystToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);

    const { totalIncome, totalExpense, netBalance } = res.body.data;
    expect(totalIncome).toBeGreaterThanOrEqual(60000);
    expect(totalExpense).toBeGreaterThanOrEqual(20000);
    expect(netBalance).toBe(parseFloat((totalIncome - totalExpense).toFixed(2)));
  });

  it('includes record counts', async () => {
    const res = await request(app)
      .get('/api/dashboard/summary')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.body.data.totalRecords).toBeGreaterThanOrEqual(4);
    expect(res.body.data.incomeCount).toBeGreaterThanOrEqual(2);
    expect(res.body.data.expenseCount).toBeGreaterThanOrEqual(2);
  });
});

// ─────────────────────────────────────────────────────────────
// GET /api/dashboard/by-category
// ─────────────────────────────────────────────────────────────
describe('GET /api/dashboard/by-category', () => {
  it('returns category breakdown array', async () => {
    const res = await request(app)
      .get('/api/dashboard/by-category')
      .set('Authorization', `Bearer ${analystToken}`);

    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.data)).toBe(true);
    expect(res.body.data.length).toBeGreaterThanOrEqual(3); // Salary, Freelance, Rent, Food
  });

  it('each category entry has income, expense, net fields', async () => {
    const res = await request(app)
      .get('/api/dashboard/by-category')
      .set('Authorization', `Bearer ${analystToken}`);

    for (const cat of res.body.data) {
      expect(cat).toHaveProperty('category');
      expect(cat).toHaveProperty('income');
      expect(cat).toHaveProperty('expense');
      expect(cat).toHaveProperty('net');
    }
  });

  it('net = income - expense for each category', async () => {
    const res = await request(app)
      .get('/api/dashboard/by-category')
      .set('Authorization', `Bearer ${analystToken}`);

    for (const cat of res.body.data as { income: number; expense: number; net: number }[]) {
      expect(cat.net).toBeCloseTo(cat.income - cat.expense, 2);
    }
  });
});

// ─────────────────────────────────────────────────────────────
// GET /api/dashboard/trends
// ─────────────────────────────────────────────────────────────
describe('GET /api/dashboard/trends', () => {
  it('returns an array (current-month data present)', async () => {
    const res = await request(app)
      .get('/api/dashboard/trends?months=3')
      .set('Authorization', `Bearer ${analystToken}`);

    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.data)).toBe(true);
    // Records were seeded with new Date() so current month should appear
    expect(res.body.data.length).toBeGreaterThanOrEqual(1);
  });

  it('each trend entry has month, income, expense, net', async () => {
    const res = await request(app)
      .get('/api/dashboard/trends?months=6')
      .set('Authorization', `Bearer ${analystToken}`);

    for (const t of res.body.data as { month: string; income: number; expense: number; net: number }[]) {
      expect(t).toHaveProperty('month');
      expect(t).toHaveProperty('income');
      expect(t).toHaveProperty('expense');
      expect(t).toHaveProperty('net');
      expect(typeof t.month).toBe('string');
    }
  });

  it('returns 422 for invalid months param', async () => {
    const res = await request(app)
      .get('/api/dashboard/trends?months=abc')
      .set('Authorization', `Bearer ${analystToken}`);
    expect(res.status).toBe(422);
  });
});

// ─────────────────────────────────────────────────────────────
// GET /api/dashboard/recent
// ─────────────────────────────────────────────────────────────
describe('GET /api/dashboard/recent', () => {
  it('returns recent records (default limit=10)', async () => {
    const res = await request(app)
      .get('/api/dashboard/recent')
      .set('Authorization', `Bearer ${analystToken}`);

    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.data)).toBe(true);
    expect(res.body.data.length).toBeGreaterThanOrEqual(1);
  });

  it('respects custom limit', async () => {
    const res = await request(app)
      .get('/api/dashboard/recent?limit=2')
      .set('Authorization', `Bearer ${analystToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data.length).toBeLessThanOrEqual(2);
  });

  it('records are ordered by date descending', async () => {
    const res = await request(app)
      .get('/api/dashboard/recent')
      .set('Authorization', `Bearer ${analystToken}`);

    const dates = res.body.data.map((r: { date: string }) => new Date(r.date).getTime());
    for (let i = 0; i < dates.length - 1; i++) {
      expect(dates[i]).toBeGreaterThanOrEqual(dates[i + 1]);
    }
  });
});
