import { Request, Response, NextFunction } from 'express';
import { Role } from '../types';
import { sendError } from '../utils/response';

/**
 * RBAC guard factory.
 * Usage: requireRoles(Role.ADMIN, Role.ANALYST)
 */
export function requireRoles(...roles: string[]) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      sendError(res, 'Unauthorized. Please log in.', 401);
      return;
    }

    if (!roles.includes(req.user.role)) {
      sendError(
        res,
        `Access denied. Required role(s): ${roles.join(', ')}. Your role: ${req.user.role}`,
        403
      );
      return;
    }

    next();
  };
}

export { Role };
