-- ============================================================
-- SpendLens: Full Database Initialization
-- PostgreSQL 15 — All tables, indexes, triggers, functions
-- ============================================================

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";

-- ============================================================
-- CORE TABLES
-- ============================================================

-- Users
CREATE TABLE IF NOT EXISTS users (
  user_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email VARCHAR(255) UNIQUE NOT NULL,
  full_name VARCHAR(100) NOT NULL,
  password_hash TEXT NOT NULL,
  phone VARCHAR(20),
  timezone VARCHAR(50) DEFAULT 'Asia/Kolkata',
  is_verified BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Accounts
CREATE TABLE IF NOT EXISTS accounts (
  account_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  account_name VARCHAR(100) NOT NULL,
  account_type VARCHAR(30) CHECK (account_type IN ('savings','current','credit','wallet')),
  bank_name VARCHAR(100),
  currency CHAR(3) DEFAULT 'INR',
  balance DECIMAL(14,2) DEFAULT 0,
  is_primary BOOLEAN DEFAULT FALSE,
  linked_at TIMESTAMPTZ DEFAULT now()
);

-- Categories (self-referential for hierarchy)
CREATE TABLE IF NOT EXISTS categories (
  category_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  parent_category_id UUID REFERENCES categories(category_id),
  name VARCHAR(80) NOT NULL,
  icon VARCHAR(10),
  color_hex CHAR(7),
  is_system BOOLEAN DEFAULT TRUE
);

-- Merchants
CREATE TABLE IF NOT EXISTS merchants (
  merchant_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  merchant_name VARCHAR(150) NOT NULL,
  merchant_code VARCHAR(50),
  mcc_code VARCHAR(10),
  city VARCHAR(80),
  country CHAR(2) DEFAULT 'IN',
  logo_url TEXT
);

-- Transactions (range-partitioned by month)
CREATE TABLE IF NOT EXISTS transactions (
  transaction_id UUID DEFAULT gen_random_uuid(),
  account_id UUID NOT NULL,
  merchant_id UUID,
  category_id UUID,
  amount DECIMAL(14,2) NOT NULL CHECK (amount != 0),
  type VARCHAR(10) NOT NULL CHECK (type IN ('credit','debit')),
  status VARCHAR(20) DEFAULT 'completed',
  transaction_date DATE NOT NULL,
  description TEXT,
  metadata JSONB,
  created_at TIMESTAMPTZ DEFAULT now(),
  PRIMARY KEY (transaction_id, transaction_date)
) PARTITION BY RANGE (transaction_date);

-- ============================================================
-- MONTHLY PARTITIONS (2024 + 2025 + 2026)
-- ============================================================

DO $$ 
DECLARE 
  yr INT;
  m INT;
  start_date DATE;
  end_date DATE;
BEGIN
  FOR yr IN 2024..2026 LOOP
    FOR m IN 1..12 LOOP
      start_date := make_date(yr, m, 1);
      IF m = 12 THEN
        end_date := make_date(yr + 1, 1, 1);
      ELSE
        end_date := make_date(yr, m + 1, 1);
      END IF;
      
      EXECUTE format(
        'CREATE TABLE IF NOT EXISTS transactions_%s_%s PARTITION OF transactions
         FOR VALUES FROM (%L) TO (%L)',
        yr, lpad(m::text, 2, '0'),
        start_date, end_date
      );
    END LOOP;
  END LOOP;
END $$;

-- Add FK constraints after partitions exist
-- (Partitioned tables need FK on individual partitions or deferred)
-- We handle referential integrity at application level for partitioned table

-- ============================================================
-- ANALYTICS TABLES
-- ============================================================

-- Budgets
CREATE TABLE IF NOT EXISTS budgets (
  budget_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  category_id UUID REFERENCES categories(category_id),
  limit_amount DECIMAL(14,2) NOT NULL CHECK (limit_amount > 0),
  period_type VARCHAR(10) DEFAULT 'monthly',
  month INT CHECK (month BETWEEN 1 AND 12),
  year INT,
  notify_at_80 BOOLEAN DEFAULT TRUE,
  notify_at_100 BOOLEAN DEFAULT TRUE
);

-- Tags
CREATE TABLE IF NOT EXISTS tags (
  tag_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  name VARCHAR(50) NOT NULL,
  color_hex CHAR(7)
);

-- Transaction Tags (M2M junction)
CREATE TABLE IF NOT EXISTS transaction_tags (
  transaction_id UUID NOT NULL,
  tag_id UUID NOT NULL REFERENCES tags(tag_id) ON DELETE CASCADE,
  PRIMARY KEY (transaction_id, tag_id)
);

-- Alerts
CREATE TABLE IF NOT EXISTS alerts (
  alert_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  alert_type VARCHAR(40) NOT NULL,
  threshold_amount DECIMAL(14,2),
  is_active BOOLEAN DEFAULT TRUE,
  triggered_at TIMESTAMPTZ,
  channel VARCHAR(20) DEFAULT 'in-app'
);

-- Recurring rules
CREATE TABLE IF NOT EXISTS recurring_rules (
  rule_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  merchant_id UUID REFERENCES merchants(merchant_id),
  typical_amount DECIMAL(14,2),
  frequency VARCHAR(20) CHECK (frequency IN ('weekly','monthly','quarterly','annual')),
  next_expected_date DATE,
  is_confirmed BOOLEAN DEFAULT FALSE
);

-- Monthly summaries (materialized summary table)
CREATE TABLE IF NOT EXISTS monthly_summaries (
  summary_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  month INT NOT NULL,
  year INT NOT NULL,
  total_income DECIMAL(14,2) DEFAULT 0,
  total_expense DECIMAL(14,2) DEFAULT 0,
  net_savings DECIMAL(14,2) DEFAULT 0,
  txn_count INT DEFAULT 0,
  top_categories JSONB,
  refreshed_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(user_id, month, year)
);

-- Audit log (append-only, trigger-populated)
CREATE TABLE IF NOT EXISTS audit_log (
  log_id BIGSERIAL PRIMARY KEY,
  user_id UUID,
  table_name VARCHAR(60),
  operation VARCHAR(10),
  old_values JSONB,
  new_values JSONB,
  occurred_at TIMESTAMPTZ DEFAULT now(),
  ip_address INET
);

-- ============================================================
-- INDEXES
-- ============================================================

CREATE INDEX IF NOT EXISTS idx_accounts_user ON accounts(user_id);
CREATE INDEX IF NOT EXISTS idx_txn_account_date ON transactions(account_id, transaction_date DESC);
CREATE INDEX IF NOT EXISTS idx_txn_category ON transactions(category_id);
CREATE INDEX IF NOT EXISTS idx_txn_merchant ON transactions(merchant_id);
CREATE INDEX IF NOT EXISTS idx_txn_status ON transactions(transaction_date) WHERE status = 'completed';
CREATE INDEX IF NOT EXISTS idx_txn_metadata ON transactions USING GIN (metadata jsonb_path_ops);
CREATE INDEX IF NOT EXISTS idx_merchants_name_trgm ON merchants USING GIN (merchant_name gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_budgets_user ON budgets(user_id, month, year);
CREATE INDEX IF NOT EXISTS idx_tags_user ON tags(user_id);
CREATE INDEX IF NOT EXISTS idx_audit_table ON audit_log(table_name, occurred_at DESC);

-- ============================================================
-- TRIGGER FUNCTIONS
-- ============================================================

-- Auto-update account balance on transaction insert
CREATE OR REPLACE FUNCTION update_balance() RETURNS TRIGGER AS $$
BEGIN
  UPDATE accounts SET balance = balance +
    CASE WHEN NEW.type = 'credit' THEN NEW.amount ELSE -NEW.amount END
  WHERE account_id = NEW.account_id;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Audit log trigger for transactions
CREATE OR REPLACE FUNCTION log_transaction_changes() RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO audit_log(table_name, operation, old_values, new_values)
  VALUES (
    'transactions',
    TG_OP,
    CASE WHEN TG_OP = 'DELETE' THEN row_to_json(OLD)::jsonb ELSE NULL END,
    CASE WHEN TG_OP != 'DELETE' THEN row_to_json(NEW)::jsonb ELSE NULL END
  );
  RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql;

-- Auto-update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at() RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ============================================================
-- TRIGGERS (applied to each partition)
-- ============================================================

-- We need to attach triggers to partitions since PG doesn't propagate
-- triggers on partitioned tables automatically before PG 13+
-- In PG 13+ triggers on parent DO propagate, so this works:

CREATE TRIGGER trg_balance
  AFTER INSERT ON transactions
  FOR EACH ROW EXECUTE FUNCTION update_balance();

CREATE TRIGGER trg_audit
  AFTER INSERT OR UPDATE OR DELETE ON transactions
  FOR EACH ROW EXECUTE FUNCTION log_transaction_changes();

CREATE TRIGGER trg_users_updated_at
  BEFORE UPDATE ON users
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- ============================================================
-- STORED FUNCTION: Budget Status
-- ============================================================

CREATE OR REPLACE FUNCTION get_budget_status(p_user_id UUID, p_month INT, p_year INT)
RETURNS TABLE(
  category_name TEXT,
  budget_limit DECIMAL,
  spent DECIMAL,
  pct DECIMAL
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    c.name::TEXT,
    b.limit_amount,
    COALESCE(SUM(t.amount), 0)::DECIMAL,
    ROUND(COALESCE(SUM(t.amount), 0) / b.limit_amount * 100, 1)::DECIMAL
  FROM budgets b
  JOIN categories c USING (category_id)
  LEFT JOIN transactions t ON t.category_id = b.category_id
    AND EXTRACT(MONTH FROM t.transaction_date) = p_month
    AND EXTRACT(YEAR FROM t.transaction_date) = p_year
    AND t.type = 'debit'
  WHERE b.user_id = p_user_id AND b.month = p_month AND b.year = p_year
  GROUP BY c.name, b.limit_amount;
END;
$$ LANGUAGE plpgsql;

-- ============================================================
-- SEED: System Categories
-- ============================================================

INSERT INTO categories (name, icon, color_hex, is_system) VALUES
  ('Food & Dining',    '🍔', '#ef4444', TRUE),
  ('Transport',        '🚗', '#f97316', TRUE),
  ('Shopping',         '🛒', '#eab308', TRUE),
  ('Entertainment',    '🎬', '#8b5cf6', TRUE),
  ('Health',           '💊', '#10b981', TRUE),
  ('Education',        '📚', '#3b82f6', TRUE),
  ('Bills & Utilities','💡', '#6366f1', TRUE),
  ('Rent',             '🏠', '#ec4899', TRUE),
  ('Travel',           '✈️', '#14b8a6', TRUE),
  ('Groceries',        '🥦', '#22c55e', TRUE),
  ('Salary',           '💰', '#059669', TRUE),
  ('Freelance',        '💻', '#0ea5e9', TRUE),
  ('Investment',       '📈', '#7c3aed', TRUE),
  ('Transfer',         '🔄', '#64748b', TRUE),
  ('Other',            '📦', '#94a3b8', TRUE)
ON CONFLICT DO NOTHING;

-- Sub-categories under Food & Dining
INSERT INTO categories (parent_category_id, name, icon, color_hex, is_system)
SELECT category_id, sub.name, sub.icon, sub.color_hex, TRUE
FROM categories, (VALUES
  ('Restaurants',  '🍽️', '#ef4444'),
  ('Coffee',       '☕', '#b45309'),
  ('Fast Food',    '🍟', '#dc2626'),
  ('Delivery',     '📦', '#f87171')
) AS sub(name, icon, color_hex)
WHERE categories.name = 'Food & Dining'
ON CONFLICT DO NOTHING;
