import { Router } from 'express';
import {
  listRecords,
  getRecordById,
  createRecord,
  updateRecord,
  deleteRecord,
} from './records.controller';
import { authenticate } from '../../middleware/auth';
import { requireRoles } from '../../middleware/rbac';
import { validate } from '../../middleware/validate';
import {
  createRecordSchema,
  updateRecordSchema,
  listRecordsQuerySchema,
} from './records.schema';
import { Role } from '../../types';

const router = Router();

// All record routes require authentication
router.use(authenticate);

/**
 * @openapi
 * /api/records:
 *   get:
 *     tags: [Records]
 *     summary: List financial records (all authenticated users)
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - { in: query, name: type, schema: { type: string, enum: [INCOME, EXPENSE] } }
 *       - { in: query, name: category, schema: { type: string } }
 *       - { in: query, name: startDate, schema: { type: string, format: date-time } }
 *       - { in: query, name: endDate, schema: { type: string, format: date-time } }
 *       - { in: query, name: search, schema: { type: string } }
 *       - { in: query, name: page, schema: { type: integer, default: 1 } }
 *       - { in: query, name: limit, schema: { type: integer, default: 20 } }
 *       - { in: query, name: sortBy, schema: { type: string, enum: [date, amount, createdAt], default: date } }
 *       - { in: query, name: sortOrder, schema: { type: string, enum: [asc, desc], default: desc } }
 *     responses:
 *       200: { description: Paginated list of financial records }
 */
router.get('/', validate(listRecordsQuerySchema, 'query'), listRecords);

/**
 * @openapi
 * /api/records/{id}:
 *   get:
 *     tags: [Records]
 *     summary: Get a single financial record by ID
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - { in: path, name: id, required: true, schema: { type: string } }
 *     responses:
 *       200: { description: Financial record }
 *       404: { description: Not found }
 */
router.get('/:id', getRecordById);

/**
 * @openapi
 * /api/records:
 *   post:
 *     tags: [Records]
 *     summary: Create a financial record (Admin only)
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [amount, type, category, date]
 *             properties:
 *               amount:      { type: number, example: 5000 }
 *               type:        { type: string, enum: [INCOME, EXPENSE] }
 *               category:    { type: string, example: "Salary" }
 *               date:        { type: string, format: date-time, example: "2024-01-15T00:00:00.000Z" }
 *               description: { type: string, example: "Monthly salary" }
 *     responses:
 *       201: { description: Record created }
 *       403: { description: Forbidden }
 *       422: { description: Validation error }
 */
router.post('/', requireRoles(Role.ADMIN), validate(createRecordSchema), createRecord);

/**
 * @openapi
 * /api/records/{id}:
 *   patch:
 *     tags: [Records]
 *     summary: Partially update a financial record (Admin only)
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - { in: path, name: id, required: true, schema: { type: string } }
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               amount:      { type: number }
 *               type:        { type: string, enum: [INCOME, EXPENSE] }
 *               category:    { type: string }
 *               date:        { type: string, format: date-time }
 *               description: { type: string }
 *     responses:
 *       200: { description: Record updated }
 *       404: { description: Not found }
 */
router.patch('/:id', requireRoles(Role.ADMIN), validate(updateRecordSchema), updateRecord);

/**
 * @openapi
 * /api/records/{id}:
 *   delete:
 *     tags: [Records]
 *     summary: Soft-delete a financial record (Admin only)
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - { in: path, name: id, required: true, schema: { type: string } }
 *     responses:
 *       200: { description: Record deleted (soft) }
 *       404: { description: Not found }
 */
router.delete('/:id', requireRoles(Role.ADMIN), deleteRecord);

export default router;
