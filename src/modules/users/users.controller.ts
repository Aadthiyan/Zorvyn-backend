import { Request, Response, NextFunction } from 'express';
import { UsersService } from './users.service';
import { ListUsersQuery, UpdateUserInput } from './users.schema';
import { sendSuccess } from '../../utils/response';

const usersService = new UsersService();

export async function listUsers(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { users, pagination } = await usersService.list(req.query as unknown as ListUsersQuery);
    sendSuccess(res, users, 'Users retrieved.', 200, pagination);
  } catch (err) {
    next(err);
  }
}

export async function getUserById(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const user = await usersService.getById(req.params.id);
    sendSuccess(res, user, 'User retrieved.');
  } catch (err) {
    next(err);
  }
}

export async function updateUser(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const updated = await usersService.update(req.params.id, req.body as UpdateUserInput, req.user!.id);
    sendSuccess(res, updated, 'User updated.');
  } catch (err) {
    next(err);
  }
}

export async function deactivateUser(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const user = await usersService.deactivate(req.params.id, req.user!.id);
    sendSuccess(res, user, 'User deactivated.');
  } catch (err) {
    next(err);
  }
}
