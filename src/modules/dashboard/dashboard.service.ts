import { prisma } from '../../lib/prisma';

export class DashboardService {
  /**
   * Overall financial summary: total income, total expense, net balance, record counts
   */
  async getSummary() {
    const records = await prisma.financialRecord.findMany({
      where: { isDeleted: false },
      select: { amount: true, type: true },
    });

    const totalIncome = records
      .filter((r) => r.type === 'INCOME')
      .reduce((sum, r) => sum + r.amount, 0);

    const totalExpense = records
      .filter((r) => r.type === 'EXPENSE')
      .reduce((sum, r) => sum + r.amount, 0);

    return {
      totalIncome: parseFloat(totalIncome.toFixed(2)),
      totalExpense: parseFloat(totalExpense.toFixed(2)),
      netBalance: parseFloat((totalIncome - totalExpense).toFixed(2)),
      totalRecords: records.length,
      incomeCount: records.filter((r) => r.type === 'INCOME').length,
      expenseCount: records.filter((r) => r.type === 'EXPENSE').length,
    };
  }

  /**
   * Category-wise breakdown of income and expenses
   */
  async getByCategory() {
    const records = await prisma.financialRecord.findMany({
      where: { isDeleted: false },
      select: { amount: true, type: true, category: true },
    });

    const categoryMap: Record<string, { income: number; expense: number; net: number }> = {};

    for (const r of records) {
      if (!categoryMap[r.category]) {
        categoryMap[r.category] = { income: 0, expense: 0, net: 0 };
      }
      if (r.type === 'INCOME') {
        categoryMap[r.category].income += r.amount;
      } else {
        categoryMap[r.category].expense += r.amount;
      }
      categoryMap[r.category].net =
        categoryMap[r.category].income - categoryMap[r.category].expense;
    }

    return Object.entries(categoryMap)
      .map(([category, data]) => ({
        category,
        income: parseFloat(data.income.toFixed(2)),
        expense: parseFloat(data.expense.toFixed(2)),
        net: parseFloat(data.net.toFixed(2)),
      }))
      .sort((a, b) => Math.abs(b.income + b.expense) - Math.abs(a.income + a.expense));
  }

  /**
   * Monthly trends — income vs expense per month
   */
  async getTrends(months = 6) {
    const since = new Date();
    since.setMonth(since.getMonth() - months + 1);
    since.setDate(1);
    since.setHours(0, 0, 0, 0);

    const records = await prisma.financialRecord.findMany({
      where: { isDeleted: false, date: { gte: since } },
      select: { amount: true, type: true, date: true },
      orderBy: { date: 'asc' },
    });

    const trendsMap: Record<string, { month: string; income: number; expense: number; net: number }> = {};

    for (const r of records) {
      const key = `${r.date.getFullYear()}-${String(r.date.getMonth() + 1).padStart(2, '0')}`;
      if (!trendsMap[key]) {
        trendsMap[key] = { month: key, income: 0, expense: 0, net: 0 };
      }
      if (r.type === 'INCOME') trendsMap[key].income += r.amount;
      else trendsMap[key].expense += r.amount;
      trendsMap[key].net = trendsMap[key].income - trendsMap[key].expense;
    }

    return Object.values(trendsMap)
      .sort((a, b) => a.month.localeCompare(b.month))
      .map((t) => ({
        ...t,
        income: parseFloat(t.income.toFixed(2)),
        expense: parseFloat(t.expense.toFixed(2)),
        net: parseFloat(t.net.toFixed(2)),
      }));
  }

  /**
   * Recent activity — last N records across income and expense
   */
  async getRecent(limit = 10) {
    return prisma.financialRecord.findMany({
      where: { isDeleted: false },
      select: {
        id: true,
        amount: true,
        type: true,
        category: true,
        date: true,
        description: true,
        createdBy: { select: { id: true, name: true } },
      },
      orderBy: { date: 'desc' },
      take: limit,
    });
  }
}
