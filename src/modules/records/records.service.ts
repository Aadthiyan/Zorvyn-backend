import { prisma } from '../../lib/prisma';
import { CreateRecordInput, UpdateRecordInput, ListRecordsQuery } from './records.schema';
import { buildPagination } from '../../utils/response';
import { AppError } from '../../utils/AppError';

const RECORD_WITH_CREATOR = {
  id: true,
  amount: true,
  type: true,
  category: true,
  date: true,
  description: true,
  isDeleted: true,
  createdAt: true,
  updatedAt: true,
  createdBy: {
    select: { id: true, name: true, email: true, role: true },
  },
} as const;

export class RecordsService {
  async list(query: ListRecordsQuery) {
    const { type, category, startDate, endDate, search, page, limit, sortBy, sortOrder } = query;
    const skip = (page - 1) * limit;

    // Build where clause dynamically
    const where: Record<string, unknown> = { isDeleted: false };

    if (type) where.type = type;

    if (category) where.category = category;

    if (startDate || endDate) {
      where.date = {
        ...(startDate ? { gte: new Date(startDate) } : {}),
        ...(endDate ? { lte: new Date(endDate) } : {}),
      };
    }

    if (search) {
      where.OR = [
        { description: { contains: search } },
        { category: { contains: search } },
      ];
    }

    const orderBy = { [sortBy]: sortOrder };

    const [records, total] = await Promise.all([
      prisma.financialRecord.findMany({
        where,
        select: RECORD_WITH_CREATOR,
        skip,
        take: limit,
        orderBy,
      }),
      prisma.financialRecord.count({ where }),
    ]);

    return { records, pagination: buildPagination(total, page, limit) };
  }

  async getById(id: string) {
    const record = await prisma.financialRecord.findFirst({
      where: { id, isDeleted: false },
      select: RECORD_WITH_CREATOR,
    });
    if (!record) throw new AppError('Financial record not found.', 404);
    return record;
  }

  async create(input: CreateRecordInput, userId: string) {
    return prisma.financialRecord.create({
      data: {
        amount: input.amount,
        type: input.type,
        category: input.category,
        date: new Date(input.date),
        description: input.description,
        createdById: userId,
      },
      select: RECORD_WITH_CREATOR,
    });
  }

  async update(id: string, input: UpdateRecordInput) {
    const existing = await prisma.financialRecord.findFirst({ where: { id, isDeleted: false } });
    if (!existing) throw new AppError('Financial record not found.', 404);

    return prisma.financialRecord.update({
      where: { id },
      data: {
        ...(input.amount !== undefined && { amount: input.amount }),
        ...(input.type && { type: input.type }),
        ...(input.category && { category: input.category }),
        ...(input.date && { date: new Date(input.date) }),
        ...(input.description !== undefined && { description: input.description }),
      },
      select: RECORD_WITH_CREATOR,
    });
  }

  async softDelete(id: string) {
    const existing = await prisma.financialRecord.findFirst({ where: { id, isDeleted: false } });
    if (!existing) throw new AppError('Financial record not found.', 404);

    return prisma.financialRecord.update({
      where: { id },
      data: { isDeleted: true },
      select: { id: true, isDeleted: true },
    });
  }
}
