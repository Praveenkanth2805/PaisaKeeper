
import { getDatabase } from "@/database/client";

export type Budget = {
  id: string;
  categoryId: string;
  limitAmount: number;
  month: string;
  createdAt: string;
  updatedAt: string;
};

export type SavingsGoal = {
  id: string;
  name: string;
  targetAmount: number;
  savedAmount: number;
  targetDate: string | null;
  createdAt: string;
  updatedAt: string;
};

export type MonthlyReport = {
  income: number;
  expense: number;
  net: number;
  categories: { categoryId: string; amount: number }[];
};

const createId = () => {
  const random = Math.random().toString(36).slice(2);
  return `rp_${Date.now()}_${random}`;
};

async function ensureTables() {
  const db = await getDatabase();
  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS budgets (
      id TEXT PRIMARY KEY NOT NULL,
      categoryId TEXT NOT NULL,
      limitAmount INTEGER NOT NULL CHECK(limitAmount > 0),
      month TEXT NOT NULL,
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL,
      UNIQUE(categoryId, month)
    );
    CREATE TABLE IF NOT EXISTS savings_goals (
      id TEXT PRIMARY KEY NOT NULL,
      name TEXT NOT NULL,
      targetAmount INTEGER NOT NULL CHECK(targetAmount > 0),
      savedAmount INTEGER NOT NULL DEFAULT 0 CHECK(savedAmount >= 0),
      targetDate TEXT,
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL
    );
  `);
}

export const financeRepository = {
  async getBudgets(month: string): Promise<Budget[]> {
    await ensureTables();
    const db = await getDatabase();
    return db.getAllAsync<Budget>(
      "SELECT * FROM budgets WHERE month = ? ORDER BY createdAt DESC",
      month
    );
  },

  async createBudget(input: {
    categoryId: string;
    limitAmount: number;
    month: string;
  }): Promise<void> {
    if (!Number.isSafeInteger(input.limitAmount) || input.limitAmount <= 0) {
      throw new Error("Enter a valid budget amount.");
    }
    await ensureTables();
    const db = await getDatabase();
    const now = new Date().toISOString();
    await db.runAsync(
      `INSERT INTO budgets (id, categoryId, limitAmount, month, createdAt, updatedAt)
       VALUES (?, ?, ?, ?, ?, ?)`,
      createId(),
      input.categoryId.trim(),
      input.limitAmount,
      input.month,
      now,
      now
    );
  },

  async deleteBudget(id: string): Promise<void> {
    const db = await getDatabase();
    await db.runAsync("DELETE FROM budgets WHERE id = ?", id);
  },

  async getSavingsGoals(): Promise<SavingsGoal[]> {
    await ensureTables();
    const db = await getDatabase();
    return db.getAllAsync<SavingsGoal>(
      "SELECT * FROM savings_goals ORDER BY createdAt DESC"
    );
  },

  async createSavingsGoal(input: {
    name: string;
    targetAmount: number;
    targetDate?: string | null;
  }): Promise<void> {
    if (!input.name.trim()) throw new Error("Enter a goal name.");
    if (!Number.isSafeInteger(input.targetAmount) || input.targetAmount <= 0) {
      throw new Error("Enter a valid target amount.");
    }
    await ensureTables();
    const db = await getDatabase();
    const now = new Date().toISOString();
    await db.runAsync(
      `INSERT INTO savings_goals
       (id, name, targetAmount, savedAmount, targetDate, createdAt, updatedAt)
       VALUES (?, ?, ?, 0, ?, ?, ?)`,
      createId(),
      input.name.trim(),
      input.targetAmount,
      input.targetDate ?? null,
      now,
      now
    );
  },

  async addSavingsContribution(id: string, amount: number): Promise<void> {
    if (!Number.isSafeInteger(amount) || amount <= 0) {
      throw new Error("Enter a valid contribution amount.");
    }
    const db = await getDatabase();
    const now = new Date().toISOString();
    const result = await db.runAsync(
      `UPDATE savings_goals
       SET savedAmount = savedAmount + ?, updatedAt = ?
       WHERE id = ? AND savedAmount + ? <= targetAmount`,
      amount,
      now,
      id,
      amount
    );
    if (result.changes === 0) {
      throw new Error("Contribution exceeds the remaining goal amount.");
    }
  },

  async deleteSavingsGoal(id: string): Promise<void> {
    const db = await getDatabase();
    await db.runAsync("DELETE FROM savings_goals WHERE id = ?", id);
  },

  async getMonthlyReport(month: string): Promise<MonthlyReport> {
    const db = await getDatabase();
    const start = `${month}-01`;
    const [incomeRow, expenseRow, categoryRows] = await Promise.all([
      db.getFirstAsync<{ total: number | null }>(
        `SELECT COALESCE(SUM(amount), 0) AS total
         FROM transactions
         WHERE type = 'income' AND deletedAt IS NULL
         AND EXISTS (SELECT 1 FROM accounts WHERE accounts.id = transactions.accountId AND accounts.showInReports = 1)
         AND substr(transactionDate, 1, 7) = ?`,
        month
      ),
      db.getFirstAsync<{ total: number | null }>(
        `SELECT COALESCE(SUM(amount), 0) AS total
         FROM transactions
         WHERE type = 'expense' AND deletedAt IS NULL
         AND EXISTS (SELECT 1 FROM accounts WHERE accounts.id = transactions.accountId AND accounts.showInReports = 1)
         AND substr(transactionDate, 1, 7) = ?`,
        month
      ),
      db.getAllAsync<{ categoryId: string; amount: number }>(
        `SELECT categoryId, SUM(amount) AS amount
         FROM transactions
         WHERE type = 'expense' AND deletedAt IS NULL
         AND EXISTS (SELECT 1 FROM accounts WHERE accounts.id = transactions.accountId AND accounts.showInReports = 1)
         AND substr(transactionDate, 1, 7) = ?
         GROUP BY categoryId
         ORDER BY amount DESC`,
        month
      )
    ]);
    const income = incomeRow?.total ?? 0;
    const expense = expenseRow?.total ?? 0;
    return {
      income,
      expense,
      net: income - expense,
      categories: categoryRows
    };
  }
};
