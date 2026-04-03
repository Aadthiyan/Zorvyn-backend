import { Request, Response, NextFunction } from 'express';
import { RecordsService } from './records.service';
import { CreateRecordInput, UpdateRecordInput, ListRecordsQuery } from './records.schema';
import { sendSuccess, sendCreated } from '../../utils/response';

const recordsService = new RecordsService();

export async function listRecords(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { records, pagination } = await recordsService.list(req.query as unknown as ListRecordsQuery);
    sendSuccess(res, records, 'Records retrieved.', 200, pagination);
  } catch (err) {
    next(err);
  }
}

export async function getRecordById(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const record = await recordsService.getById(req.params.id);
    sendSuccess(res, record, 'Record retrieved.');
  } catch (err) {
    next(err);
  }
}

export async function createRecord(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const record = await recordsService.create(req.body as CreateRecordInput, req.user!.id);
    sendCreated(res, record, 'Financial record created.');
  } catch (err) {
    next(err);
  }
}

export async function updateRecord(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const record = await recordsService.update(req.params.id, req.body as UpdateRecordInput);
    sendSuccess(res, record, 'Financial record updated.');
  } catch (err) {
    next(err);
  }
}

export async function deleteRecord(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const result = await recordsService.softDelete(req.params.id);
    sendSuccess(res, result, 'Financial record deleted.');
  } catch (err) {
    next(err);
  }
}
