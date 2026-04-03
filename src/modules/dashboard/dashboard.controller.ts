import { Request, Response, NextFunction } from 'express';
import { DashboardService } from './dashboard.service';
import { sendSuccess, sendError } from '../../utils/response';

const dashboardService = new DashboardService();

export async function getSummary(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const summary = await dashboardService.getSummary();
    sendSuccess(res, summary, 'Dashboard summary retrieved.');
  } catch (err) {
    next(err);
  }
}

export async function getByCategory(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const data = await dashboardService.getByCategory();
    sendSuccess(res, data, 'Category breakdown retrieved.');
  } catch (err) {
    next(err);
  }
}

export async function getTrends(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const raw = parseInt((req.query.months as string) || '6', 10);
    if (isNaN(raw)) {
      sendError(res, 'Validation failed.', 422, [{ field: 'months', message: 'months must be a valid integer' }]);
      return;
    }
    const data = await dashboardService.getTrends(Math.min(Math.max(raw, 1), 24));
    sendSuccess(res, data, 'Monthly trends retrieved.');
  } catch (err) {
    next(err);
  }
}

export async function getRecent(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const limit = parseInt((req.query.limit as string) || '10', 10);
    const data = await dashboardService.getRecent(Math.min(Math.max(limit, 1), 50));
    sendSuccess(res, data, 'Recent activity retrieved.');
  } catch (err) {
    next(err);
  }
}
