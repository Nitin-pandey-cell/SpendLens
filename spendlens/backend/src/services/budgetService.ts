import prisma from '../db/prisma';
import pool from '../db/pool';
import { createAppError } from '../middleware/errorHandler';

export async function getBudgets(userId: string) {
  return prisma.budget.findMany({
    where: { user_id: userId },
    include: { category: true },
    orderBy: { year: 'desc' },
  });
}

export async function createBudget(data: {
  userId: string;
  categoryId: string;
  limitAmount: number;
  month: number;
  year: number;
  notifyAt80?: boolean;
  notifyAt100?: boolean;
}) {
  const existing = await prisma.budget.findFirst({
    where: {
      user_id: data.userId,
      category_id: data.categoryId,
      month: data.month,
      year: data.year,
    },
  });
  if (existing) throw createAppError('Budget already exists for this category and month', 409);

  return prisma.budget.create({
    data: {
      user_id: data.userId,
      category_id: data.categoryId,
      limit_amount: data.limitAmount,
      month: data.month,
      year: data.year,
      notify_at_80: data.notifyAt80 ?? true,
      notify_at_100: data.notifyAt100 ?? true,
    },
    include: { category: true },
  });
}

export async function getBudgetStatus(userId: string, month: number, year: number) {
  const result = await pool.query(`SELECT * FROM get_budget_status($1, $2, $3)`, [userId, month, year]);
  return result.rows;
}

export async function deleteBudget(userId: string, budgetId: string) {
  const budget = await prisma.budget.findFirst({ where: { budget_id: budgetId, user_id: userId } });
  if (!budget) throw createAppError('Budget not found', 404);
  return prisma.budget.delete({ where: { budget_id: budgetId } });
}
