export const BACKUP_FORMAT_VERSION = 1;

export const BACKUP_TABLE_NAMES = [
  "accounts",
  "transactions",
  "categories",
  "budgets",
  "savings_goals",
  "notification_preferences",
  "bill_reminders",
  "notification_inbox",
  "budget_alert_history"
] as const;

export type BackupTableName = (typeof BACKUP_TABLE_NAMES)[number];

export type BackupRow = Record<string, unknown>;

export type BackupData = Record<BackupTableName, BackupRow[]>;

export type BackupPayload = {
  app: "PaisaKeeper";
  appVersion: string;
  backupFormatVersion: number;
  databaseVersion: number;
  createdAt: string;
  data: BackupData;
};