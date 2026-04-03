import { Router } from 'express';
import { getSummary, getByCategory, getTrends, getRecent } from './dashboard.controller';
import { authenticate } from '../../middleware/auth';
import { requireRoles } from '../../middleware/rbac';
import { Role } from '../../types';

const router = Router();

// All dashboard routes require authentication
router.use(authenticate);

/**
 * @openapi
 * /api/dashboard/summary:
 *   get:
 *     tags: [Dashboard]
 *     summary: Overall financial summary (Analyst + Admin)
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Summary with total income, expense, net balance
 *         content:
 *           application/json:
 *             example:
 *               success: true
 *               message: "Dashboard summary retrieved."
 *               data:
 *                 totalIncome: 310000
 *                 totalExpense: 123000
 *                 netBalance: 187000
 *                 totalRecords: 24
 *                 incomeCount: 9
 *                 expenseCount: 15
 */
router.get('/summary', requireRoles(Role.ANALYST, Role.ADMIN), getSummary);

/**
 * @openapi
 * /api/dashboard/by-category:
 *   get:
 *     tags: [Dashboard]
 *     summary: Category-wise income and expense breakdown (Analyst + Admin)
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200: { description: Array of categories with income/expense/net totals }
 */
router.get('/by-category', requireRoles(Role.ANALYST, Role.ADMIN), getByCategory);

/**
 * @openapi
 * /api/dashboard/trends:
 *   get:
 *     tags: [Dashboard]
 *     summary: Monthly income vs expense trends (Analyst + Admin)
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: months
 *         schema: { type: integer, default: 6, minimum: 1, maximum: 24 }
 *         description: Number of past months to include
 *     responses:
 *       200: { description: Monthly trend data }
 */
router.get('/trends', requireRoles(Role.ANALYST, Role.ADMIN), getTrends);

/**
 * @openapi
 * /api/dashboard/recent:
 *   get:
 *     tags: [Dashboard]
 *     summary: Recent financial activity (all authenticated users)
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: limit
 *         schema: { type: integer, default: 10, minimum: 1, maximum: 50 }
 *     responses:
 *       200: { description: Recent records }
 */
router.get('/recent', getRecent);

export default router;
