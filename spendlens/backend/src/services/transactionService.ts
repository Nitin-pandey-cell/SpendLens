import pool from '../db/pool';
import prisma from '../db/prisma';
import { createAppError } from '../middleware/errorHandler';

interface TransactionFilters {
  userId: string;
  accountId?: string;
  categoryId?: string;
  type?: 'credit' | 'debit';
  status?: string;
  startDate?: string;
  endDate?: string;
  search?: string;
  page?: number;
  limit?: number;
}

export async function getTransactions(filters: TransactionFilters) {
  const page = filters.page || 1;
  const limit = filters.limit || 20;
  const offset = (page - 1) * limit;

  // Build WHERE clauses dynamically
  const conditions: string[] = ['a.user_id = $1'];
  const params: any[] = [filters.userId];
  let paramIndex = 2;

  if (filters.accountId) {
    conditions.push(`t.account_id = $${paramIndex}`);
    params.push(filters.accountId);
    paramIndex++;
  }

  if (filters.categoryId) {
    conditions.push(`t.category_id = $${paramIndex}`);
    params.push(filters.categoryId);
    paramIndex++;
  }

  if (filters.type) {
    conditions.push(`t.type = $${paramIndex}`);
    params.push(filters.type);
    paramIndex++;
  }

  if (filters.status) {
    conditions.push(`t.status = $${paramIndex}`);
    params.push(filters.status);
    paramIndex++;
  }

  if (filters.startDate) {
    conditions.push(`t.transaction_date >= $${paramIndex}::date`);
    params.push(filters.startDate);
    paramIndex++;
  }

  if (filters.endDate) {
    conditions.push(`t.transaction_date <= $${paramIndex}::date`);
    params.push(filters.endDate);
    paramIndex++;
  }

  if (filters.search) {
    conditions.push(`(t.description ILIKE $${paramIndex} OR m.merchant_name ILIKE $${paramIndex})`);
    params.push(`%${filters.search}%`);
    paramIndex++;
  }

  const whereClause = conditions.join(' AND ');

  // Count query
  const countQuery = `
    SELECT COUNT(*) as total
    FROM transactions t
    JOIN accounts a USING (account_id)
    LEFT JOIN merchants m USING (merchant_id)
    WHERE ${whereClause}
  `;

  // Data query with pagination
  const dataQuery = `
    SELECT 
      t.transaction_id, t.account_id, t.merchant_id, t.category_id,
      t.amount, t.type, t.status, t.transaction_date, t.description,
      t.metadata, t.created_at,
      a.account_name, a.bank_name,
      m.merchant_name,
      c.name as category_name, c.icon as category_icon, c.color_hex as category_color
    FROM transactions t
    JOIN accounts a USING (account_id)
    LEFT JOIN merchants m USING (merchant_id)
    LEFT JOIN categories c USING (category_id)
    WHERE ${whereClause}
    ORDER BY t.transaction_date DESC, t.created_at DESC
    LIMIT $${paramIndex} OFFSET $${paramIndex + 1}
  `;

  params.push(limit, offset);

  const [countResult, dataResult] = await Promise.all([
    pool.query(countQuery, params.slice(0, paramIndex - 1)),
    pool.query(dataQuery, params),
  ]);

  const total = parseInt(countResult.rows[0].total, 10);

  // Get tags for each transaction
  const txnIds = dataResult.rows.map((r: any) => r.transaction_id);
  let tagsMap: Record<string, any[]> = {};

  if (txnIds.length > 0) {
    const tagsResult = await pool.query(
      `SELECT tt.transaction_id, t.tag_id, t.name, t.color_hex
       FROM transaction_tags tt
       JOIN tags t USING (tag_id)
       WHERE tt.transaction_id = ANY($1)`,
      [txnIds]
    );

    for (const row of tagsResult.rows) {
      if (!tagsMap[row.transaction_id]) tagsMap[row.transaction_id] = [];
      tagsMap[row.transaction_id].push({
        tag_id: row.tag_id,
        name: row.name,
        color_hex: row.color_hex,
      });
    }
  }

  const transactions = dataResult.rows.map((row: any) => ({
    ...row,
    tags: tagsMap[row.transaction_id] || [],
  }));

  return {
    transactions,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
}

export async function createTransaction(data: {
  accountId: string;
  merchantId?: string;
  categoryId?: string;
  amount: number;
  type: 'credit' | 'debit';
  transactionDate: string;
  description?: string;
  metadata?: Record<string, any>;
}) {
  const result = await pool.query(
    `INSERT INTO transactions (account_id, merchant_id, category_id, amount, type, transaction_date, description, metadata)
     VALUES ($1, $2, $3, $4, $5, $6::date, $7, $8::jsonb)
     RETURNING *`,
    [
      data.accountId,
      data.merchantId || null,
      data.categoryId || null,
      data.amount,
      data.type,
      data.transactionDate,
      data.description || null,
      data.metadata ? JSON.stringify(data.metadata) : null,
    ]
  );

  return result.rows[0];
}

export async function updateTransaction(
  userId: string,
  transactionId: string,
  data: Partial<{
    categoryId: string;
    amount: number;
    type: string;
    description: string;
    transactionDate: string;
    status: string;
    metadata: Record<string, any>;
  }>
) {
  // Verify ownership
  const ownership = await pool.query(
    `SELECT t.transaction_id FROM transactions t
     JOIN accounts a USING (account_id)
     WHERE t.transaction_id = $1 AND a.user_id = $2
     LIMIT 1`,
    [transactionId, userId]
  );

  if (ownership.rows.length === 0) {
    throw createAppError('Transaction not found', 404);
  }

  const setClauses: string[] = [];
  const params: any[] = [];
  let idx = 1;

  if (data.categoryId !== undefined) {
    setClauses.push(`category_id = $${idx}`);
    params.push(data.categoryId);
    idx++;
  }
  if (data.amount !== undefined) {
    setClauses.push(`amount = $${idx}`);
    params.push(data.amount);
    idx++;
  }
  if (data.type !== undefined) {
    setClauses.push(`type = $${idx}`);
    params.push(data.type);
    idx++;
  }
  if (data.description !== undefined) {
    setClauses.push(`description = $${idx}`);
    params.push(data.description);
    idx++;
  }
  if (data.status !== undefined) {
    setClauses.push(`status = $${idx}`);
    params.push(data.status);
    idx++;
  }
  if (data.metadata !== undefined) {
    setClauses.push(`metadata = $${idx}::jsonb`);
    params.push(JSON.stringify(data.metadata));
    idx++;
  }

  if (setClauses.length === 0) {
    throw createAppError('No fields to update', 400);
  }

  // We need transaction_date for the partition key
  const txn = await pool.query(
    `SELECT transaction_date FROM transactions WHERE transaction_id = $1 LIMIT 1`,
    [transactionId]
  );
  const txnDate = txn.rows[0].transaction_date;

  params.push(transactionId);
  params.push(txnDate);

  const result = await pool.query(
    `UPDATE transactions SET ${setClauses.join(', ')}
     WHERE transaction_id = $${idx} AND transaction_date = $${idx + 1}
     RETURNING *`,
    params
  );

  return result.rows[0];
}

export async function deleteTransaction(userId: string, transactionId: string) {
  const ownership = await pool.query(
    `SELECT t.transaction_id, t.transaction_date FROM transactions t
     JOIN accounts a USING (account_id)
     WHERE t.transaction_id = $1 AND a.user_id = $2
     LIMIT 1`,
    [transactionId, userId]
  );

  if (ownership.rows.length === 0) {
    throw createAppError('Transaction not found', 404);
  }

  const txnDate = ownership.rows[0].transaction_date;

  await pool.query(
    `DELETE FROM transactions WHERE transaction_id = $1 AND transaction_date = $2`,
    [transactionId, txnDate]
  );
}

export async function bulkImport(
  userId: string,
  accountId: string,
  transactions: Array<{
    amount: number;
    type: 'credit' | 'debit';
    transactionDate: string;
    description?: string;
    categoryId?: string;
  }>
) {
  // Verify account ownership
  const account = await prisma.account.findFirst({
    where: { account_id: accountId, user_id: userId },
  });

  if (!account) {
    throw createAppError('Account not found', 404);
  }

  // ACID transaction for bulk import
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const results = [];
    for (const txn of transactions) {
      const result = await client.query(
        `INSERT INTO transactions (account_id, category_id, amount, type, transaction_date, description)
         VALUES ($1, $2, $3, $4, $5::date, $6)
         RETURNING *`,
        [accountId, txn.categoryId || null, txn.amount, txn.type, txn.transactionDate, txn.description || null]
      );
      results.push(result.rows[0]);
    }

    await client.query('COMMIT');
    return { imported: results.length, transactions: results };
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}
