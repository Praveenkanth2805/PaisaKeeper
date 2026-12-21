import Constants from "expo-constants";
import { getDatabase } from "../../database/client";
import { DATABASE_VERSION } from "../../database/schema";
import {
  BACKUP_FORMAT_VERSION,
  BACKUP_TABLE_NAMES,
  type BackupData,
  type BackupPayload,
  type BackupRow
} from "./backup.types";

const DEFAULT_ACCOUNT_IDS = [
  "11111111-1111-4111-8111-111111111111",
  "22222222-2222-4222-8222-222222222222"
];

/** Returns true when the database contains user-created or user-entered data. */
export async function hasUserBackupData(): Promise<boolean> {
  const db = await getDatabase();
  const tableExists = async (table: string) => Boolean(await db.getFirstAsync<{ name: string }>(
    "SELECT name FROM sqlite_master WHERE type = 'table' AND name = ?",
    table
  ));
  const hasRows = async (table: string, where = "1 = 1", params: string[] = []) => {
    if (!(await tableExists(table))) return false;
    const row = await db.getFirstAsync<{ found: number }>(
      `SELECT 1 AS found FROM "${table}" WHERE ${where} LIMIT 1`,
      ...params
    );
    return Boolean(row);
  };

  if (await hasRows("transactions")) return true;
  if (await hasRows("accounts", "id NOT IN (?, ?) OR openingBalance != 0 OR isArchived != 0 OR deletedAt IS NOT NULL OR updatedAt != createdAt", DEFAULT_ACCOUNT_IDS)) return true;
  if (await hasRows("categories", "id NOT IN (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) OR isArchived != 0 OR deletedAt IS NOT NULL OR name NOT IN (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) OR updatedAt != createdAt", [
    "food", "transport", "shopping", "bills", "health", "education", "entertainment", "other_expense",
    "salary", "business", "investment", "gift", "other_income",
    "Food & Dining", "Transport", "Shopping", "Bills & Utilities", "Health", "Education", "Entertainment", "Others",
    "Salary", "Business", "Investment", "Gift", "Others"
  ])) return true;

  if (await hasRows("notification_preferences", "notificationsEnabled != 1 OR billRemindersEnabled != 1 OR budgetAlertsEnabled != 1 OR savingsRemindersEnabled != 1 OR recurringRemindersEnabled != 1")) return true;

  for (const table of ["budgets", "savings_goals", "bill_reminders", "notification_inbox", "budget_alert_history"]) {
    if (await hasRows(table)) return true;
  }

  return false;
}

export async function exportBackupData(): Promise<BackupPayload> {
  const db = await getDatabase();
  const data = {} as BackupData;

  for (const table of BACKUP_TABLE_NAMES) {
    const exists = await db.getFirstAsync<{ name: string }>(
      "SELECT name FROM sqlite_master WHERE type = 'table' AND name = ?",
      table
    );

    if (!exists) {
      throw new Error(`Cannot create backup: database table "${table}" is missing.`);
    }

    data[table] = await db.getAllAsync<BackupRow>(
      `SELECT * FROM "${table}"`
    );
  }

  return {
    app: "PaisaKeeper",
    appVersion: Constants.expoConfig?.version ?? "unknown",
    backupFormatVersion: BACKUP_FORMAT_VERSION,
    databaseVersion: DATABASE_VERSION,
    createdAt: new Date().toISOString(),
    data
  };
}

export async function exportBackupJson(): Promise<string> {
  const payload = await exportBackupData();
  return JSON.stringify(payload);
}
