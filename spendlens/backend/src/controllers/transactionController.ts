import { Response, NextFunction } from 'express';
import { AuthRequest } from '../middleware/auth';
import * as txnService from '../services/transactionService';

export async function getTransactions(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const result = await txnService.getTransactions({
      userId: req.user!.userId,
      accountId: req.query.accountId as string,
      categoryId: req.query.categoryId as string,
      type: req.query.type as 'credit' | 'debit',
      status: req.query.status as string,
      startDate: req.query.startDate as string,
      endDate: req.query.endDate as string,
      search: req.query.search as string,
      page: parseInt(req.query.page as string) || 1,
      limit: parseInt(req.query.limit as string) || 20,
    });
    res.json(result);
  } catch (err) { next(err); }
}

export async function createTransaction(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const txn = await txnService.createTransaction(req.body);
    res.status(201).json(txn);
  } catch (err) { next(err); }
}

export async function updateTransaction(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const txn = await txnService.updateTransaction(req.user!.userId, req.params.id, req.body);
    res.json(txn);
  } catch (err) { next(err); }
}

export async function deleteTransaction(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    await txnService.deleteTransaction(req.user!.userId, req.params.id);
    res.json({ message: 'Transaction deleted' });
  } catch (err) { next(err); }
}

export async function bulkImport(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const { accountId, transactions } = req.body;
    const result = await txnService.bulkImport(req.user!.userId, accountId, transactions);
    res.status(201).json(result);
  } catch (err) { next(err); }
}
