import prisma from '../db/prisma';
import pool from '../db/pool';

export async function getRecurringRules(userId: string) {
  return prisma.recurringRule.findMany({
    where: { user_id: userId },
    include: { merchant: true },
    orderBy: { next_expected_date: 'asc' },
  });
}

export async function detectRecurring(userId: string) {
  // Find merchants with 2+ transactions at similar amounts in regular intervals
  const result = await pool.query(
    `WITH merchant_txns AS (
       SELECT m.merchant_id, m.merchant_name,
         t.amount, t.transaction_date,
         COUNT(*) OVER (PARTITION BY m.merchant_id) AS txn_count,
         AVG(t.amount) OVER (PARTITION BY m.merchant_id) AS avg_amount,
         STDDEV(t.amount) OVER (PARTITION BY m.merchant_id) AS std_amount
       FROM transactions t
       JOIN merchants m USING (merchant_id)
       JOIN accounts a USING (account_id)
       WHERE a.user_id = $1 AND t.type = 'debit' AND t.status = 'completed'
     ),
     candidates AS (
       SELECT DISTINCT merchant_id, merchant_name, avg_amount, txn_count,
         CASE
           WHEN txn_count >= 12 THEN 'monthly'
           WHEN txn_count >= 4 THEN 'quarterly'
           ELSE 'annual'
         END AS frequency
       FROM merchant_txns
       WHERE txn_count >= 2 AND (std_amount IS NULL OR std_amount / NULLIF(avg_amount, 0) < 0.2)
     )
     SELECT * FROM candidates ORDER BY avg_amount DESC LIMIT 20`,
    [userId]
  );

  // Upsert detected rules
  for (const row of result.rows) {
    const existing = await prisma.recurringRule.findFirst({
      where: { user_id: userId, merchant_id: row.merchant_id },
    });
    if (!existing) {
      await prisma.recurringRule.create({
        data: {
          user_id: userId,
          merchant_id: row.merchant_id,
          typical_amount: row.avg_amount,
          frequency: row.frequency,
          is_confirmed: false,
        },
      });
    }
  }

  return result.rows;
}

export async function confirmRule(userId: string, ruleId: string) {
  return prisma.recurringRule.updateMany({
    where: { rule_id: ruleId, user_id: userId },
    data: { is_confirmed: true },
  });
}

export async function dismissRule(userId: string, ruleId: string) {
  return prisma.recurringRule.deleteMany({
    where: { rule_id: ruleId, user_id: userId },
  });
}
