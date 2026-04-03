import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { config } from '../config/env';
import { JwtPayload } from '../types';
import { sendError } from '../utils/response';
import { prisma } from '../lib/prisma';

export async function authenticate(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      sendError(res, 'Access denied. No token provided.', 401);
      return;
    }

    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, config.jwt.secret) as JwtPayload;

    // Verify user still exists and is active
    const user = await prisma.user.findUnique({
      where: { id: decoded.userId },
      select: { id: true, name: true, email: true, role: true, status: true },
    });

    if (!user) {
      sendError(res, 'User not found.', 401);
      return;
    }

    if (user.status === 'INACTIVE') {
      sendError(res, 'Account is deactivated. Contact an administrator.', 403);
      return;
    }

    req.user = { id: user.id, name: user.name, email: user.email, role: user.role };
    next();
  } catch (err) {
    if (err instanceof jwt.TokenExpiredError) {
      sendError(res, 'Token has expired. Please login again.', 401);
    } else if (err instanceof jwt.JsonWebTokenError) {
      sendError(res, 'Invalid token.', 401);
    } else {
      next(err);
    }
  }
}
