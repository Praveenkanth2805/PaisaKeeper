
import * as SecureStore from "expo-secure-store";
import { getDatabase } from "../../database/client";
import {
  BACKUP_TABLE_NAMES,
  type BackupRow,
  type BackupTableName
} from "./backup.types";
import {
  decryptBackupPayload,
  decryptDriveBackupPayload,
  generateDriveEncryptionKey
} from "./backup-crypto.service";
import { parseAndValidateBackup } from "./backup-validation.service";
import { createEncryptedBackup } from "./backup.service";
import { readEncryptedBackup } from "./backup-storage.service";
import { backupSettingsService } from "./backup-settings.service";
import { rebuildBillReminderSchedules } from "../notifications/bill-reminder.utils";
import { notificationPreferencesRepository } from "../notifications/notification-preferences.repository";
import { useAccountStore } from "../../store/account.store";
import { useCategoryStore } from "../../store/category.store";
import { useTransactionStore } from "../../store/transaction.store";

const DRIVE_RESTORE_SAFETY_KEY = "paisakeeper_drive_restore_safety_password";

const DELETE_ORDER: BackupTableName[] = [
  "budget_alert_history",
  "notification_inbox",
  "bill_reminders",
  "transactions",
  "budgets",
  "savings_goals",
  "notification_preferences",
  "categories",
  "accounts"
];

const INSERT_ORDER: BackupTableName[] = [
  "accounts",
  "categories",
  "transactions",
  "budgets",
  "savings_goals",
  "notification_preferences",
  "bill_reminders",
  "notification_inbox",
  "budget_alert_history"
];

type RestoreResult = {
  safetyBackupUri: string;
  notificationsRestored: boolean;
};

async function ensureFinanceTables(): Promise<void> {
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

async function getTableColumns(
  db: Awaited<ReturnType<typeof getDatabase>>,
  table: BackupTableName
): Promise<string[]> {
  const columns = await db.getAllAsync<{ name: string }>(
    `PRAGMA table_info("${table}")`
  );

  if (!columns.length) {
    throw new Error(`Required database table "${table}" is missing.`);
  }

  return columns.map((column) => column.name);
}

function getSqlValue(value: unknown): string | number | null {
  if (
    value === null ||
    typeof value === "string" ||
    typeof value === "number"
  ) {
    if (typeof value === "number" && !Number.isFinite(value)) {
      throw new Error("Backup contains an invalid numeric value.");
    }

    return value;
  }

  if (typeof value === "boolean") {
    return value ? 1 : 0;
  }

  throw new Error("Backup contains an unsupported database value.");
}

async function insertTableRows(
  db: Awaited<ReturnType<typeof getDatabase>>,
  table: BackupTableName,
  rows: BackupRow[],
  availableColumns: string[]
): Promise<void> {
  const allowedColumns = new Set(availableColumns);

  for (const row of rows) {
    const entries = Object.entries(row);
    const backupColumns = new Set(entries.map(([key]) => key));

    const unknownColumns = entries
      .map(([key]) => key)
      .filter((key) => !allowedColumns.has(key));

    if (unknownColumns.length) {
      throw new Error(
        `Backup contains unsupported columns in "${table}": ${unknownColumns.join(", ")}.`
      );
    }

    const missingColumns = availableColumns.filter(
      (column) => !backupColumns.has(column)
    );

    if (missingColumns.length) {
      throw new Error(
        `Backup is missing columns in "${table}": ${missingColumns.join(", ")}.`
      );
    }

    const columns = entries.map(([key]) => `"${key}"`);
    const placeholders = entries.map(() => "?").join(", ");
    const values = entries.map(([, value]) => getSqlValue(value));

    await db.runAsync(
      `INSERT INTO "${table}" (${columns.join(", ")}) VALUES (${placeholders})`,
      ...values
    );
  }
}

async function replaceDatabaseData(
  payload: ReturnType<typeof parseAndValidateBackup>
): Promise<void> {
  const db = await getDatabase();
  const tableColumns = new Map<BackupTableName, string[]>();

  for (const table of BACKUP_TABLE_NAMES) {
    tableColumns.set(table, await getTableColumns(db, table));
  }

  await db.withExclusiveTransactionAsync(async (transaction) => {
    for (const table of DELETE_ORDER) {
      await transaction.runAsync(`DELETE FROM "${table}"`);
    }

    for (const table of INSERT_ORDER) {
      await insertTableRows(
        transaction,
        table,
        payload.data[table],
        tableColumns.get(table) ?? []
      );
    }

    const foreignKeyErrors = await transaction.getAllAsync(
      "PRAGMA foreign_key_check"
    );

    if (foreignKeyErrors.length) {
      throw new Error("Restored data failed foreign-key validation.");
    }

    const integrity = await transaction.getFirstAsync<{
      integrity_check: string;
    }>("PRAGMA integrity_check");

    if (integrity?.integrity_check !== "ok") {
      throw new Error("Restored database failed its integrity check.");
    }
  });
}

async function createDriveRestoreSafetyBackup(): Promise<string> {
  const previousKey = await SecureStore.getItemAsync(
    DRIVE_RESTORE_SAFETY_KEY
  );
  const previousSettings = await backupSettingsService.get();
  const safetyPassword = await generateDriveEncryptionKey();

  try {
    const backup = await createEncryptedBackup(
      safetyPassword,
      "PaisaKeeper-Drive-Restore-Safety"
    );

    await SecureStore.setItemAsync(
      DRIVE_RESTORE_SAFETY_KEY,
      safetyPassword
    );

    await backupSettingsService.setDriveRestoreSafetyBackupUri(
      backup.uri
    );

    return backup.uri;
  } catch (error) {
    if (previousKey) {
      await SecureStore.setItemAsync(
        DRIVE_RESTORE_SAFETY_KEY,
        previousKey
      );
    } else {
      await SecureStore.deleteItemAsync(DRIVE_RESTORE_SAFETY_KEY);
    }

    if (previousSettings.driveRestoreSafetyBackupUri) {
      await backupSettingsService.setDriveRestoreSafetyBackupUri(
        previousSettings.driveRestoreSafetyBackupUri
      );
    } else {
      await backupSettingsService.clearDriveRestoreSafetyBackup();
    }

    throw error;
  }
}

async function applyRestoredBackup(
  payload: ReturnType<typeof parseAndValidateBackup>,
  safetyBackupUri: string
): Promise<RestoreResult> {
  await replaceDatabaseData(payload);

  let notificationsRestored = false;

  try {
    const preferences = await notificationPreferencesRepository.get();

    await rebuildBillReminderSchedules(
      preferences.notificationsEnabled &&
      preferences.billRemindersEnabled
    );

    notificationsRestored = true;
  } catch {
    notificationsRestored = false;
  }

  try {
    await Promise.all([
      useAccountStore.getState().reload(),
      useCategoryStore.getState().reload(),
      useTransactionStore.getState().reload()
    ]);
  } catch {
    throw new Error(
      "Backup data was restored, but the app could not refresh its in-memory data. Restart PaisaKeeper. The safety backup is preserved."
    );
  }

  return {
    safetyBackupUri,
    notificationsRestored
  };
}

export async function restoreEncryptedBackup(
  encryptedContent: string,
  password: string
): Promise<RestoreResult> {
  const decrypted = await decryptBackupPayload(encryptedContent, password);
  const payload = parseAndValidateBackup(decrypted);

  await ensureFinanceTables();

  const safetyBackup = await createEncryptedBackup(
    password,
    "PaisaKeeper-Safety"
  );

  return applyRestoredBackup(payload, safetyBackup.uri);
}

export async function restoreGoogleDriveBackup(
  encryptedContent: string,
  encryptionKey: string
): Promise<RestoreResult> {
  const decrypted = await decryptDriveBackupPayload(
    encryptedContent,
    encryptionKey
  );

  const payload = parseAndValidateBackup(decrypted);

  await ensureFinanceTables();

  const safetyBackupUri = await createDriveRestoreSafetyBackup();

  return applyRestoredBackup(payload, safetyBackupUri);
}

export async function restoreDriveRestoreSafetyBackup(): Promise<RestoreResult> {
  const [safetyPassword, settings] = await Promise.all([
    SecureStore.getItemAsync(DRIVE_RESTORE_SAFETY_KEY),
    backupSettingsService.get()
  ]);

  const safetyBackupUri = settings.driveRestoreSafetyBackupUri;

  if (!safetyPassword || !safetyBackupUri) {
    throw new Error("No recoverable Google Drive safety backup was found.");
  }

  const encryptedContent = await readEncryptedBackup(safetyBackupUri);
  const decrypted = await decryptBackupPayload(
    encryptedContent,
    safetyPassword
  );
  const payload = parseAndValidateBackup(decrypted);

  await ensureFinanceTables();

  return applyRestoredBackup(payload, safetyBackupUri);
}
