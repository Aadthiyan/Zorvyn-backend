import { prisma } from '../../lib/prisma';
import { UpdateUserInput, ListUsersQuery } from './users.schema';
import { buildPagination } from '../../utils/response';
import { AppError } from '../../utils/AppError';

const USER_SAFE_SELECT = {
  id: true,
  name: true,
  email: true,
  role: true,
  status: true,
  createdAt: true,
  updatedAt: true,
} as const;

export class UsersService {
  async list(query: ListUsersQuery) {
    const { role, status, page, limit } = query;
    const skip = (page - 1) * limit;

    const where = {
      ...(role && { role }),
      ...(status && { status }),
    };

    const [users, total] = await Promise.all([
      prisma.user.findMany({
        where,
        select: USER_SAFE_SELECT,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      prisma.user.count({ where }),
    ]);

    return { users, pagination: buildPagination(total, page, limit) };
  }

  async getById(id: string) {
    const user = await prisma.user.findUnique({ where: { id }, select: USER_SAFE_SELECT });
    if (!user) throw new AppError('User not found.', 404);
    return user;
  }

  async update(id: string, input: UpdateUserInput, requesterId: string) {
    // Prevent admins from demoting themselves
    if (id === requesterId && input.role && input.role !== 'ADMIN') {
      throw new AppError('You cannot change your own role.', 400);
    }

    const existing = await prisma.user.findUnique({ where: { id } });
    if (!existing) throw new AppError('User not found.', 404);

    return prisma.user.update({
      where: { id },
      data: input,
      select: USER_SAFE_SELECT,
    });
  }

  async deactivate(id: string, requesterId: string) {
    if (id === requesterId) {
      throw new AppError('You cannot deactivate your own account.', 400);
    }
    const existing = await prisma.user.findUnique({ where: { id } });
    if (!existing) throw new AppError('User not found.', 404);

    return prisma.user.update({
      where: { id },
      data: { status: 'INACTIVE' },
      select: USER_SAFE_SELECT,
    });
  }
}
