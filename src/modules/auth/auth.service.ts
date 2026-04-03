import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { prisma } from '../../lib/prisma';
import { config } from '../../config/env';
import { RegisterInput, LoginInput } from './auth.schema';
import { AppError } from '../../utils/AppError';

export class AuthService {
  async register(input: RegisterInput) {
    const existing = await prisma.user.findUnique({ where: { email: input.email } });
    if (existing) {
      throw new AppError('Email is already registered.', 409);
    }

    const hashed = await bcrypt.hash(input.password, 10);
    const user = await prisma.user.create({
      data: {
        name: input.name,
        email: input.email,
        password: hashed,
        role: input.role ?? 'VIEWER',
      },
      select: { id: true, name: true, email: true, role: true, status: true, createdAt: true },
    });

    const token = this.signToken(user.id, user.email, user.role);
    return { user, token };
  }

  async login(input: LoginInput) {
    const user = await prisma.user.findUnique({ where: { email: input.email } });

    if (!user) {
      throw new AppError('Invalid email or password.', 401);
    }

    if (user.status === 'INACTIVE') {
      throw new AppError('Account is deactivated. Contact an administrator.', 403);
    }

    const valid = await bcrypt.compare(input.password, user.password);
    if (!valid) {
      throw new AppError('Invalid email or password.', 401);
    }

    const token = this.signToken(user.id, user.email, user.role);
    const { password: _, ...safeUser } = user;
    return { user: safeUser, token };
  }

  async getProfile(userId: string) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, name: true, email: true, role: true, status: true, createdAt: true, updatedAt: true },
    });
    if (!user) {
      throw new AppError('User not found.', 404);
    }
    return user;
  }

  private signToken(userId: string, email: string, role: string): string {
    return jwt.sign({ userId, email, role }, config.jwt.secret, {
      expiresIn: config.jwt.expiresIn as jwt.SignOptions['expiresIn'],
    });
  }
}
