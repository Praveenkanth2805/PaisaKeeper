export const DATABASE_VERSION = 10;

export const INITIAL_SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS accounts (
  id TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL,
  type TEXT NOT NULL,
  openingBalance INTEGER NOT NULL DEFAULT 0,
  currentBalance INTEGER NOT NULL DEFAULT 0,
  institution TEXT,
  accountNumberLastFour TEXT,
  color TEXT NOT NULL,
  icon TEXT NOT NULL,
  isArchived INTEGER NOT NULL DEFAULT 0,
  showOnHome INTEGER NOT NULL DEFAULT 1,
  showInAccountList INTEGER NOT NULL DEFAULT 1,
  showInTransactionHistory INTEGER NOT NULL DEFAULT 1,
  showInReports INTEGER NOT NULL DEFAULT 1,
  transactionPermission TEXT NOT NULL DEFAULT 'full',
  createdAt TEXT NOT NULL,
  updatedAt TEXT NOT NULL,
  deletedAt TEXT,
  version INTEGER NOT NULL DEFAULT 1,
  syncStatus TEXT NOT NULL DEFAULT 'pending'
);

CREATE TABLE IF NOT EXISTS transactions (
  id TEXT PRIMARY KEY NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('income', 'expense', 'transfer')),
  amount INTEGER NOT NULL CHECK (amount > 0),
  title TEXT NOT NULL,
  description TEXT,
  categoryId TEXT,
  accountId TEXT NOT NULL,
  destinationAccountId TEXT,
  paymentMethod TEXT NOT NULL,
  transactionDate TEXT NOT NULL,
  receiptUri TEXT,
  isRecurring INTEGER NOT NULL DEFAULT 0,
  recurringRuleId TEXT,
  createdAt TEXT NOT NULL,
  updatedAt TEXT NOT NULL,
  deletedAt TEXT,
  version INTEGER NOT NULL DEFAULT 1,
  syncStatus TEXT NOT NULL DEFAULT 'pending',
  FOREIGN KEY (accountId) REFERENCES accounts(id),
  FOREIGN KEY (destinationAccountId) REFERENCES accounts(id),
  CHECK (
    (type = 'transfer' AND destinationAccountId IS NOT NULL AND categoryId IS NULL)
    OR
    (type != 'transfer' AND destinationAccountId IS NULL)
  )
);

CREATE INDEX IF NOT EXISTS idx_transactions_date
ON transactions(transactionDate);

CREATE INDEX IF NOT EXISTS idx_transactions_account
ON transactions(accountId);

CREATE INDEX IF NOT EXISTS idx_transactions_category
ON transactions(categoryId);

CREATE INDEX IF NOT EXISTS idx_transactions_deleted
ON transactions(deletedAt);
`;
