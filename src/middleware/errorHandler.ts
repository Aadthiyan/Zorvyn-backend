import { Request, Response, NextFunction } from 'express';
import { config } from '../config/env';
import { AppError } from '../utils/AppError';

// Prisma error codes reference
const PRISMA_UNIQUE_VIOLATION = 'P2002';
const PRISMA_NOT_FOUND = 'P2025';

interface PrismaError extends Error {
  code?: string;
  meta?: { target?: string[] };
}

export function errorHandler(err: Error, req: Request, res: Response, _next: NextFunction): void {
  console.error(`[ERROR] ${req.method} ${req.path}:`, err.message);

  // Operational errors thrown intentionally via AppError
  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      success: false,
      message: err.message,
    });
    return;
  }

  const prismaErr = err as PrismaError;

  // Prisma unique constraint violation
  if (prismaErr.code === PRISMA_UNIQUE_VIOLATION) {
    const field = prismaErr.meta?.target?.join(', ') ?? 'field';
    res.status(409).json({
      success: false,
      message: `A record with this ${field} already exists.`,
    });
    return;
  }

  // Prisma record not found
  if (prismaErr.code === PRISMA_NOT_FOUND) {
    res.status(404).json({
      success: false,
      message: 'Record not found.',
    });
    return;
  }

  // Unexpected server errors — hide internals in production
  res.status(500).json({
    success: false,
    message: config.nodeEnv === 'production' ? 'Internal server error.' : err.message,
    ...(config.nodeEnv !== 'production' && { stack: err.stack }),
  });
}
