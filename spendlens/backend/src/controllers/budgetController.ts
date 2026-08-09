import { Response, NextFunction } from 'express';
import { AuthRequest } from '../middleware/auth';
import * as budgetService from '../services/budgetService';

export async function getBudgets(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const budgets = await budgetService.getBudgets(req.user!.userId);
    res.json(budgets);
  } catch (err) { next(err); }
}

export async function createBudget(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const budget = await budgetService.createBudget({ userId: req.user!.userId, ...req.body });
    res.status(201).json(budget);
  } catch (err) { next(err); }
}

export async function getBudgetStatus(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const month = parseInt(req.query.month as string);
    const year = parseInt(req.query.year as string);
    const status = await budgetService.getBudgetStatus(req.user!.userId, month, year);
    res.json(status);
  } catch (err) { next(err); }
}

export async function deleteBudget(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    await budgetService.deleteBudget(req.user!.userId, req.params.id);
    res.json({ message: 'Budget deleted' });
  } catch (err) { next(err); }
}
