/**
 * AppError — a typed application error that carries an HTTP status code.
 *
 * Usage:
 *   throw new AppError('User not found.', 404);
 *   throw new AppError('Email already registered.', 409);
 */
export class AppError extends Error {
  public readonly statusCode: number;
  public readonly isOperational: boolean;

  constructor(message: string, statusCode = 500) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.isOperational = true; // distinguishes expected errors from unexpected ones
    Error.captureStackTrace(this, this.constructor);
  }
}
