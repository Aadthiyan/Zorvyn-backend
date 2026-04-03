import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database...');

  // ── Users ──────────────────────────────────────────────────────────────────
  const hashedPassword = await bcrypt.hash('Password@123', 10);

  const admin = await prisma.user.upsert({
    where: { email: 'admin@zoovyn.com' },
    update: {},
    create: {
      name: 'Alice Admin',
      email: 'admin@zoovyn.com',
      password: hashedPassword,
      role: 'ADMIN',
    },
  });

  const analyst = await prisma.user.upsert({
    where: { email: 'analyst@zoovyn.com' },
    update: {},
    create: {
      name: 'Bob Analyst',
      email: 'analyst@zoovyn.com',
      password: hashedPassword,
      role: 'ANALYST',
    },
  });

  await prisma.user.upsert({
    where: { email: 'viewer@zoovyn.com' },
    update: {},
    create: {
      name: 'Carol Viewer',
      email: 'viewer@zoovyn.com',
      password: hashedPassword,
      role: 'VIEWER',
    },
  });

  console.log('✅ Users seeded');

  // ── Financial Records ──────────────────────────────────────────────────────
  const records = [
    // Income records
    { amount: 85000, type: 'INCOME', category: 'Salary',      date: new Date('2024-01-05'), description: 'Monthly salary - January',         createdById: admin.id },
    { amount: 12000, type: 'INCOME', category: 'Freelance',   date: new Date('2024-01-12'), description: 'Web development project',           createdById: admin.id },
    { amount:  3500, type: 'INCOME', category: 'Investments', date: new Date('2024-01-18'), description: 'Dividend income Q4',                createdById: admin.id },
    { amount: 85000, type: 'INCOME', category: 'Salary',      date: new Date('2024-02-05'), description: 'Monthly salary - February',         createdById: admin.id },
    { amount:  7800, type: 'INCOME', category: 'Freelance',   date: new Date('2024-02-14'), description: 'Logo design project',               createdById: analyst.id },
    { amount:  5200, type: 'INCOME', category: 'Consulting',  date: new Date('2024-02-20'), description: 'Strategy consulting session',        createdById: analyst.id },
    { amount: 85000, type: 'INCOME', category: 'Salary',      date: new Date('2024-03-05'), description: 'Monthly salary - March',            createdById: admin.id },
    { amount:  9100, type: 'INCOME', category: 'Investments', date: new Date('2024-03-15'), description: 'Stock sale proceeds',               createdById: admin.id },
    { amount:  2400, type: 'INCOME', category: 'Rental',      date: new Date('2024-03-22'), description: 'Rental property income',            createdById: analyst.id },
    // Expense records
    { amount: 18000, type: 'EXPENSE', category: 'Rent',          date: new Date('2024-01-01'), description: 'Monthly apartment rent',          createdById: admin.id },
    { amount:  4500, type: 'EXPENSE', category: 'Utilities',     date: new Date('2024-01-08'), description: 'Electricity and internet bills',  createdById: admin.id },
    { amount:  8200, type: 'EXPENSE', category: 'Food',          date: new Date('2024-01-15'), description: 'Groceries and dining',            createdById: admin.id },
    { amount:  3200, type: 'EXPENSE', category: 'Transport',     date: new Date('2024-01-20'), description: 'Fuel and public transit',         createdById: admin.id },
    { amount:  1800, type: 'EXPENSE', category: 'Healthcare',    date: new Date('2024-01-25'), description: 'Medical consultation and meds',   createdById: analyst.id },
    { amount: 18000, type: 'EXPENSE', category: 'Rent',          date: new Date('2024-02-01'), description: 'Monthly apartment rent',          createdById: admin.id },
    { amount:  3900, type: 'EXPENSE', category: 'Utilities',     date: new Date('2024-02-07'), description: 'Electricity and internet bills',  createdById: admin.id },
    { amount:  7500, type: 'EXPENSE', category: 'Food',          date: new Date('2024-02-14'), description: 'Groceries and dining',            createdById: admin.id },
    { amount: 12000, type: 'EXPENSE', category: 'Education',     date: new Date('2024-02-18'), description: 'Online course subscription',      createdById: analyst.id },
    { amount:  6800, type: 'EXPENSE', category: 'Entertainment', date: new Date('2024-02-22'), description: 'Streaming services and events',   createdById: analyst.id },
    { amount: 18000, type: 'EXPENSE', category: 'Rent',          date: new Date('2024-03-01'), description: 'Monthly apartment rent',          createdById: admin.id },
    { amount:  4100, type: 'EXPENSE', category: 'Utilities',     date: new Date('2024-03-08'), description: 'Electricity and internet bills',  createdById: admin.id },
    { amount:  9300, type: 'EXPENSE', category: 'Food',          date: new Date('2024-03-16'), description: 'Groceries and dining',            createdById: admin.id },
    { amount:  2200, type: 'EXPENSE', category: 'Transport',     date: new Date('2024-03-21'), description: 'Vehicle maintenance',             createdById: analyst.id },
    { amount:  5500, type: 'EXPENSE', category: 'Healthcare',    date: new Date('2024-03-28'), description: 'Annual health check-up',          createdById: analyst.id },
  ];

  await prisma.financialRecord.createMany({ data: records });

  console.log('✅ Financial records seeded (24 records)');
  console.log('\n📋 Demo Credentials:');
  console.log('  Admin   → admin@zoovyn.com   / Password@123');
  console.log('  Analyst → analyst@zoovyn.com / Password@123');
  console.log('  Viewer  → viewer@zoovyn.com  / Password@123');
  console.log('\n🚀 Run: npm run dev');
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
