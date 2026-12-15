import type { SQLiteDatabase } from 'expo-sqlite';
import type {
  Transaction,
  CreateTransactionInput,
} from '@/types/transaction.types';
import { getDatabase } from '../client';

type TransactionRow = {
  id: string;
  type: Transaction['type'];
  amount: number;
  title: string;
  description: string | null;
  categoryId: string | null;
  accountId: string;
  destinationAccountId: string | null;
  paymentMethod: Transaction['paymentMethod'];
  transactionDate: string;
  receiptUri: string | null;
  isRecurring: number;
  recurringRuleId: string | null;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
  version: number;
  syncStatus: Transaction['syncStatus'];
  categoryName: string | null;
  categoryIcon: string | null;
  categoryColor: string | null;
  categoryDetail: string | null;
};

function mapTransaction(row: TransactionRow): Transaction {
  return {
    ...row,
    isRecurring: Boolean(row.isRecurring),
  };
}

export const transactionRepository = {
  async getAll(includeDeleted = false): Promise<Transaction[]> {
    const db = await getDatabase();

    const rows = await db.getAllAsync<TransactionRow>(
      `SELECT * FROM transactions
       ${includeDeleted ? '' : 'WHERE deletedAt IS NULL'}
       ORDER BY transactionDate DESC`
    );

    return rows.map(mapTransaction);
  },

async getRecentCategoryIds(
  type: "income" | "expense"
): Promise<string[]> {
  const db = await getDatabase();

  const rows = await db.getAllAsync<{ categoryId: string }>(
    `SELECT categoryId
     FROM transactions
     WHERE deletedAt IS NULL
       AND type = ?
       AND categoryId IS NOT NULL
     GROUP BY categoryId
     ORDER BY MAX(updatedAt) DESC`,
    type
  );

  return rows.map((row) => row.categoryId);
},

  async getById(id: string): Promise<Transaction | null> {
    const db = await getDatabase();

    const row = await db.getFirstAsync<TransactionRow>(
      `SELECT * FROM transactions
       WHERE id = ? AND deletedAt IS NULL`,
      id
    );

    return row ? mapTransaction(row) : null;
  },

  async create(transaction: Transaction): Promise<void> {
    const db = await getDatabase();

    await db.runAsync(
      `INSERT INTO transactions (
        id, type, amount, title, description, categoryId, categoryDetail,
        categoryName, categoryIcon, categoryColor,
        accountId, destinationAccountId, paymentMethod,
        transactionDate, receiptUri, isRecurring, recurringRuleId,
        createdAt, updatedAt, deletedAt, version, syncStatus
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      transaction.id,
      transaction.type,
      transaction.amount,
      transaction.title,
      transaction.description ?? null,
      transaction.categoryId ?? null,
      transaction.categoryDetail ?? null,
      transaction.categoryName ?? null,
      transaction.categoryIcon ?? null,
      transaction.categoryColor ?? null,
      transaction.accountId,
      transaction.destinationAccountId ?? null,
      transaction.paymentMethod,
      transaction.transactionDate,
      transaction.receiptUri ?? null,
      transaction.isRecurring ? 1 : 0,
      transaction.recurringRuleId ?? null,
      transaction.createdAt,
      transaction.updatedAt,
      transaction.deletedAt,
      transaction.version,
      transaction.syncStatus
    );
  },

  async update(transaction: Transaction): Promise<void> {
    const db = await getDatabase();

    await db.runAsync(
      `UPDATE transactions SET
        type = ?, amount = ?, title = ?, description = ?,
        categoryId = ?, categoryDetail = ?, categoryName = ?, categoryIcon = ?, categoryColor = ?,
        accountId = ?, destinationAccountId = ?, paymentMethod = ?,
        transactionDate = ?, receiptUri = ?, isRecurring = ?,
        recurringRuleId = ?, updatedAt = ?, deletedAt = ?,
        version = ?, syncStatus = ?
       WHERE id = ?`,
      transaction.type,
      transaction.amount,
      transaction.title,
      transaction.description ?? null,
      transaction.categoryId ?? null,
      transaction.categoryDetail ?? null,
      transaction.categoryName ?? null,
      transaction.categoryIcon ?? null,
      transaction.categoryColor ?? null,
      transaction.accountId,
      transaction.destinationAccountId ?? null,
      transaction.paymentMethod,
      transaction.transactionDate,
      transaction.receiptUri ?? null,
      transaction.isRecurring ? 1 : 0,
      transaction.recurringRuleId ?? null,
      transaction.updatedAt,
      transaction.deletedAt,
      transaction.version,
      transaction.syncStatus,
      transaction.id
    );
  },

  async softDelete(id: string, updatedAt: string): Promise<void> {
    const db = await getDatabase();

    await db.runAsync(
      `UPDATE transactions
       SET deletedAt = ?, updatedAt = ?, version = version + 1,
           syncStatus = 'pending'
       WHERE id = ? AND deletedAt IS NULL`,
      updatedAt,
      updatedAt,
      id
    );
  },

  async deleteAll(): Promise<void> {
    const db: SQLiteDatabase = await getDatabase();
    await db.runAsync('DELETE FROM transactions');
  },
};