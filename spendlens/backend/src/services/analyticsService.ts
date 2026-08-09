import pool from '../db/pool';

// Month-over-month comparison using window function LAG()
export async function getMonthlySummary(userId: string, month: number, year: number) {
  const result = await pool.query(
    `SELECT
       COALESCE(SUM(CASE WHEN t.type='credit' THEN t.amount ELSE 0 END), 0) AS total_income,
       COALESCE(SUM(CASE WHEN t.type='debit' THEN t.amount ELSE 0 END), 0) AS total_expense,
       COALESCE(SUM(CASE WHEN t.type='credit' THEN t.amount ELSE 0 END), 0) -
       COALESCE(SUM(CASE WHEN t.type='debit' THEN t.amount ELSE 0 END), 0) AS net_savings,
       COUNT(*) AS txn_count
     FROM transactions t
     JOIN accounts a USING (account_id)
     WHERE a.user_id = $1
       AND EXTRACT(MONTH FROM t.transaction_date) = $2
       AND EXTRACT(YEAR FROM t.transaction_date) = $3
       AND t.status = 'completed'`,
    [userId, month, year]
  );

  return result.rows[0];
}

// 6-month trend using window function LAG() for month-over-month
export async function getTrend(userId: string, months: number = 6) {
  const result = await pool.query(
    `SELECT
       DATE_TRUNC('month', t.transaction_date) AS month,
       SUM(CASE WHEN t.type='debit' THEN t.amount ELSE 0 END) AS expense,
       SUM(CASE WHEN t.type='credit' THEN t.amount ELSE 0 END) AS income,
       LAG(SUM(CASE WHEN t.type='debit' THEN t.amount ELSE 0 END))
         OVER (ORDER BY DATE_TRUNC('month', t.transaction_date)) AS prev_expense,
       LAG(SUM(CASE WHEN t.type='credit' THEN t.amount ELSE 0 END))
         OVER (ORDER BY DATE_TRUNC('month', t.transaction_date)) AS prev_income
     FROM transactions t
     JOIN accounts a USING (account_id)
     WHERE a.user_id = $1
       AND t.transaction_date >= (CURRENT_DATE - ($2 || ' months')::INTERVAL)
       AND t.status = 'completed'
     GROUP BY DATE_TRUNC('month', t.transaction_date)
     ORDER BY month`,
    [userId, months]
  );

  return result.rows;
}

// Top merchants by spend — uses CTE and RANK() window function
export async function getTopMerchants(userId: string, month: number, year: number) {
  const result = await pool.query(
    `WITH ranked AS (
       SELECT
         m.merchant_name,
         m.merchant_id,
         SUM(t.amount) AS total,
         COUNT(*) AS txn_count,
         RANK() OVER (ORDER BY SUM(t.amount) DESC) AS rnk
       FROM transactions t
       JOIN merchants m USING (merchant_id)
       JOIN accounts a USING (account_id)
       WHERE a.user_id = $1
         AND EXTRACT(MONTH FROM t.transaction_date) = $2
         AND EXTRACT(YEAR FROM t.transaction_date) = $3
         AND t.type = 'debit'
         AND t.status = 'completed'
       GROUP BY m.merchant_name, m.merchant_id
     )
     SELECT * FROM ranked WHERE rnk <= 10`,
    [userId, month, year]
  );

  return result.rows;
}

// Category breakdown with percentage — CTE with window function
export async function getCategoryBreakdown(userId: string, month: number, year: number) {
  const result = await pool.query(
    `WITH totals AS (
       SELECT
         c.category_id,
         c.name AS category_name,
         c.icon,
         c.color_hex,
         SUM(t.amount) AS amount,
         COUNT(*) AS txn_count
       FROM transactions t
       JOIN categories c USING (category_id)
       JOIN accounts a USING (account_id)
       WHERE a.user_id = $1
         AND EXTRACT(MONTH FROM t.transaction_date) = $2
         AND EXTRACT(YEAR FROM t.transaction_date) = $3
         AND t.type = 'debit'
         AND t.status = 'completed'
       GROUP BY c.category_id, c.name, c.icon, c.color_hex
     )
     SELECT *,
       ROUND(amount / SUM(amount) OVER () * 100, 1) AS percentage
     FROM totals
     ORDER BY amount DESC`,
    [userId, month, year]
  );

  return result.rows;
}

// Day-of-week spending heatmap (7 days × ~5 weeks)
export async function getDayHeatmap(userId: string, month: number, year: number) {
  const result = await pool.query(
    `SELECT
       EXTRACT(DOW FROM t.transaction_date)::INT AS day_of_week,
       EXTRACT(DAY FROM t.transaction_date)::INT AS day_of_month,
       CEIL(EXTRACT(DAY FROM t.transaction_date) / 7.0)::INT AS week_num,
       SUM(CASE WHEN t.type='debit' THEN t.amount ELSE 0 END) AS amount,
       COUNT(*) AS txn_count
     FROM transactions t
     JOIN accounts a USING (account_id)
     WHERE a.user_id = $1
       AND EXTRACT(MONTH FROM t.transaction_date) = $2
       AND EXTRACT(YEAR FROM t.transaction_date) = $3
       AND t.status = 'completed'
     GROUP BY day_of_week, day_of_month, week_num
     ORDER BY day_of_month`,
    [userId, month, year]
  );

  return result.rows;
}

// Running balance (cumulative sum using window function)
export async function getRunningBalance(userId: string, months: number = 6) {
  const result = await pool.query(
    `SELECT
       t.transaction_date,
       t.amount,
       t.type,
       SUM(CASE WHEN t.type='credit' THEN t.amount ELSE -t.amount END)
         OVER (ORDER BY t.transaction_date, t.created_at) AS running_balance
     FROM transactions t
     JOIN accounts a USING (account_id)
     WHERE a.user_id = $1
       AND t.transaction_date >= (CURRENT_DATE - ($2 || ' months')::INTERVAL)
       AND t.status = 'completed'
     ORDER BY t.transaction_date, t.created_at`,
    [userId, months]
  );

  return result.rows;
}
