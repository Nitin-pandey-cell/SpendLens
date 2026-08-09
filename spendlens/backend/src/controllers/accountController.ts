import { Response, NextFunction } from 'express';
import { AuthRequest } from '../middleware/auth';
import * as accountService from '../services/accountService';

export async function getAccounts(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const accounts = await accountService.getAccounts(req.user!.userId);
    res.json(accounts);
  } catch (err) { next(err); }
}

export async function createAccount(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const account = await accountService.createAccount(req.user!.userId, req.body);
    res.status(201).json(account);
  } catch (err) { next(err); }
}

export async function updateAccount(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const account = await accountService.updateAccount(req.user!.userId, req.params.id, req.body);
    res.json(account);
  } catch (err) { next(err); }
}

export async function deleteAccount(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    await accountService.deleteAccount(req.user!.userId, req.params.id);
    res.json({ message: 'Account deleted' });
  } catch (err) { next(err); }
}
