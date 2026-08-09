import { Worker } from 'bullmq';
import redis from '../db/redis';
import pool from '../db/pool';
import * as recurringService from '../services/recurringService';

// Summary worker — refreshes monthly_summaries table
const summaryWorker = new Worker(
  'monthly-summary',
  async (job) => {
    const { userId, month, year } = job.data;
    console.log(`[SummaryWorker] Refreshing summary for user=${userId} ${month}/${year}`);

    const result = await pool.query(
      `SELECT
         COALESCE(SUM(CASE WHEN t.type='credit' THEN t.amount ELSE 0 END), 0) AS total_income,
         COALESCE(SUM(CASE WHEN t.type='debit' THEN t.amount ELSE 0 END), 0) AS total_expense,
         COUNT(*) AS txn_count
       FROM transactions t
       JOIN accounts a USING (account_id)
       WHERE a.user_id = $1
         AND EXTRACT(MONTH FROM t.transaction_date) = $2
         AND EXTRACT(YEAR FROM t.transaction_date) = $3`,
      [userId, month, year]
    );

    const row = result.rows[0];
    const netSavings = parseFloat(row.total_income) - parseFloat(row.total_expense);

    // Category breakdown for top_categories JSONB
    const catResult = await pool.query(
      `SELECT c.name, SUM(t.amount) AS amount
       FROM transactions t
       JOIN categories c USING (category_id)
       JOIN accounts a USING (account_id)
       WHERE a.user_id = $1
         AND EXTRACT(MONTH FROM t.transaction_date) = $2
         AND EXTRACT(YEAR FROM t.transaction_date) = $3
         AND t.type = 'debit'
       GROUP BY c.name ORDER BY amount DESC LIMIT 5`,
      [userId, month, year]
    );

    await pool.query(
      `INSERT INTO monthly_summaries (user_id, month, year, total_income, total_expense, net_savings, txn_count, top_categories, refreshed_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8::jsonb, now())
       ON CONFLICT (user_id, month, year)
       DO UPDATE SET total_income=$4, total_expense=$5, net_savings=$6, txn_count=$7, top_categories=$8::jsonb, refreshed_at=now()`,
      [userId, month, year, row.total_income, row.total_expense, netSavings, row.txn_count, JSON.stringify(catResult.rows)]
    );

    console.log(`[SummaryWorker] Done for ${month}/${year}`);
  },
  { connection: redis }
);

// Recurring detection worker
const recurringWorker = new Worker(
  'recurring-detect',
  async (job) => {
    const { userId } = job.data;
    console.log(`[RecurringWorker] Detecting for user=${userId}`);
    await recurringService.detectRecurring(userId);
    console.log(`[RecurringWorker] Done`);
  },
  { connection: redis }
);

summaryWorker.on('completed', (job) => console.log(`[SummaryWorker] Job ${job.id} completed`));
summaryWorker.on('failed', (job, err) => console.error(`[SummaryWorker] Job ${job?.id} failed:`, err.message));
recurringWorker.on('completed', (job) => console.log(`[RecurringWorker] Job ${job.id} completed`));
recurringWorker.on('failed', (job, err) => console.error(`[RecurringWorker] Job ${job?.id} failed:`, err.message));

export { summaryWorker, recurringWorker };
