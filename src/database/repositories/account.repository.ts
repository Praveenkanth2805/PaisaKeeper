import type { Account } from '@/types/account.types';
import { getDatabase } from '../client';

type AccountRow = {
  id: string;
  name: string;
  type: Account['type'];
  openingBalance: number;
  currentBalance: number;
  institution: string | null;
  accountNumberLastFour: string | null;
  color: string;
  icon: string;
  isArchived: number;
  showOnHome?: number;
  showInAccountList?: number;
  showInTransactionHistory?: number;
  showInReports?: number;
  transactionPermission?: Account["transactionPermission"];
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
  version: number;
  syncStatus: Account['syncStatus'];
};

function mapAccount(row: AccountRow): Account {
  return {
    ...row,
    isArchived: Boolean(row.isArchived),
    showOnHome: row.showOnHome === undefined ? true : Boolean(row.showOnHome),
    showInAccountList: row.showInAccountList === undefined ? true : Boolean(row.showInAccountList),
    showInTransactionHistory: row.showInTransactionHistory === undefined ? true : Boolean(row.showInTransactionHistory),
    showInReports: row.showInReports === undefined ? true : Boolean(row.showInReports),
    transactionPermission: row.transactionPermission ?? "full",
  };
}

export const accountRepository = {
  async getAll(includeArchived = false): Promise<Account[]> {
    const db = await getDatabase();

    const rows = await db.getAllAsync<AccountRow>(
      `SELECT * FROM accounts
       WHERE deletedAt IS NULL
       ${includeArchived ? '' : 'AND isArchived = 0'}
       ORDER BY name COLLATE NOCASE ASC`
    );

    return rows.map(mapAccount);
  },

  async getById(id: string): Promise<Account | null> {
    const db = await getDatabase();

    const row = await db.getFirstAsync<AccountRow>(
      `SELECT * FROM accounts
       WHERE id = ? AND deletedAt IS NULL`,
      id
    );

    return row ? mapAccount(row) : null;
  },

  async create(account: Account): Promise<void> {
    const db = await getDatabase();

    await db.runAsync(
      `INSERT INTO accounts (
        id, name, type, openingBalance, currentBalance,
        institution, accountNumberLastFour, color, icon,
        isArchived, showOnHome, showInAccountList, showInTransactionHistory, showInReports,
        transactionPermission, createdAt, updatedAt, deletedAt, version, syncStatus
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      account.id,
      account.name,
      account.type,
      account.openingBalance,
      account.currentBalance,
      account.institution ?? null,
      account.accountNumberLastFour ?? null,
      account.color,
      account.icon,
      account.isArchived ? 1 : 0,
      account.showOnHome ? 1 : 0,
      account.showInAccountList ? 1 : 0,
      account.showInTransactionHistory ? 1 : 0,
      account.showInReports ? 1 : 0,
      account.transactionPermission ?? "full",
      account.createdAt,
      account.updatedAt,
      account.deletedAt,
      account.version,
      account.syncStatus
    );
  },

  async update(account: Account): Promise<void> {
    const db = await getDatabase();

    await db.runAsync(
      `UPDATE accounts SET
        name = ?, type = ?, openingBalance = ?, currentBalance = ?,
        institution = ?, accountNumberLastFour = ?, color = ?,
        icon = ?, isArchived = ?, showOnHome = ?, showInAccountList = ?,
        showInTransactionHistory = ?, showInReports = ?, transactionPermission = ?, updatedAt = ?, deletedAt = ?,
        version = ?, syncStatus = ?
       WHERE id = ?`,
      account.name,
      account.type,
      account.openingBalance,
      account.currentBalance,
      account.institution ?? null,
      account.accountNumberLastFour ?? null,
      account.color,
      account.icon,
      account.isArchived ? 1 : 0,
      account.showOnHome ? 1 : 0,
      account.showInAccountList ? 1 : 0,
      account.showInTransactionHistory ? 1 : 0,
      account.showInReports ? 1 : 0,
      account.transactionPermission ?? "full",
      account.updatedAt,
      account.deletedAt,
      account.version,
      account.syncStatus,
      account.id
    );
  },

  async hasTransactions(id: string): Promise<boolean> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<{ count: number }>(
    `SELECT COUNT(*) as count FROM transactions
     WHERE accountId = ? OR destinationAccountId = ?`,
    id,
    id
  );
  return (row?.count ?? 0) > 0;
},

  async softDelete(id: string, updatedAt: string): Promise<void> {
    const db = await getDatabase();

    await db.runAsync(
      `UPDATE accounts
       SET deletedAt = ?, updatedAt = ?, version = version + 1,
           syncStatus = 'pending'
       WHERE id = ? AND deletedAt IS NULL`,
      updatedAt,
      updatedAt,
      id
    );
  },
};
