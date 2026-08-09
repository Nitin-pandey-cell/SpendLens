import { Response, NextFunction } from 'express';
import { AuthRequest } from '../middleware/auth';
import * as recurringService from '../services/recurringService';
import { recurringQueue } from '../jobs/queues';

export async function getRecurring(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const rules = await recurringService.getRecurringRules(req.user!.userId);
    res.json(rules);
  } catch (err) { next(err); }
}

export async function detectRecurring(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    await recurringQueue.add('detect', { userId: req.user!.userId });
    res.json({ message: 'Recurring detection job queued' });
  } catch (err) { next(err); }
}

export async function confirmRule(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    await recurringService.confirmRule(req.user!.userId, req.params.id);
    res.json({ message: 'Rule confirmed' });
  } catch (err) { next(err); }
}

export async function dismissRule(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    await recurringService.dismissRule(req.user!.userId, req.params.id);
    res.json({ message: 'Rule dismissed' });
  } catch (err) { next(err); }
}
