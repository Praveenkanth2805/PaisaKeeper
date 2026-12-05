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