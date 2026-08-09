import { Response, NextFunction } from 'express';
import { AuthRequest } from '../middleware/auth';
import * as analytics from '../services/analyticsService';

export async function getMonthlySummary(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const month = parseInt(req.query.month as string);
    const year = parseInt(req.query.year as string);
    const summary = await analytics.getMonthlySummary(req.user!.userId, month, year);
    res.json(summary);
  } catch (err) { next(err); }
}

export async function getTrend(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const months = parseInt(req.query.months as string) || 6;
    const trend = await analytics.getTrend(req.user!.userId, months);
    res.json(trend);
  } catch (err) { next(err); }
}

export async function getTopMerchants(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const month = parseInt(req.query.month as string);
    const year = parseInt(req.query.year as string);
    const data = await analytics.getTopMerchants(req.user!.userId, month, year);
    res.json(data);
  } catch (err) { next(err); }
}

export async function getCategoryBreakdown(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const month = parseInt(req.query.month as string);
    const year = parseInt(req.query.year as string);
    const data = await analytics.getCategoryBreakdown(req.user!.userId, month, year);
    res.json(data);
  } catch (err) { next(err); }
}

export async function getDayHeatmap(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const month = parseInt(req.query.month as string);
    const year = parseInt(req.query.year as string);
    const data = await analytics.getDayHeatmap(req.user!.userId, month, year);
    res.json(data);
  } catch (err) { next(err); }
}
