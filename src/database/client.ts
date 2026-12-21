
import * as SQLite from "expo-sqlite";
import type { SQLiteDatabase } from "expo-sqlite";
import { DATABASE_VERSION } from "./schema";
import { migrateToV1 } from "./migrations/001_initial";
import { migrateToV2 } from "./migrations/002_notifications";
import { migrateToV3 } from "./migrations/003_notification_inbox";
import { migrateToV4 } from "./migrations/004_budget_alerts";
import { migrateToV5 } from "./migrations/005_categories";
import { migrateToV6 } from "./migrations/006_category_detail";
import { migrateToV7 } from "./migrations/007_bill_reminder_schedules";
import { migrateToV8 } from "./migrations/008_notification_missed";
import { migrateToV9 } from "./migrations/009_account_permissions";
import { migrateToV10 } from "./migrations/010_account_surface_visibility";

const DATABASE_NAME = "paisakeeper.db";

let database: SQLiteDatabase | null = null;
let initializationPromise: Promise<SQLiteDatabase> | null = null;

async function runMigrations(db: SQLiteDatabase): Promise<void> {
  const result = await db.getFirstAsync<{ user_version: number }>(
    "PRAGMA user_version"
  );
  let currentVersion = result?.user_version ?? 0;

  if (currentVersion > DATABASE_VERSION) {
    throw new Error(
      `Database version ${currentVersion} is newer than supported version ${DATABASE_VERSION}.`
    );
  }

  if (currentVersion < 1) {
    await db.withTransactionAsync(async () => {
      await migrateToV1(db);
      await db.execAsync("PRAGMA user_version = 1");
    });
    currentVersion = 1;
  }

  if (currentVersion < 2) {
    await db.withTransactionAsync(async () => {
      await migrateToV2(db);
      await db.execAsync("PRAGMA user_version = 2");
    });
    currentVersion = 2;
  }

  if (currentVersion < 3) {
    await db.withTransactionAsync(async () => {
      await migrateToV3(db);
      await db.execAsync("PRAGMA user_version = 3");
    });
    currentVersion = 3;
  }

  if (currentVersion < 4) {
    await db.withTransactionAsync(async () => {
      await migrateToV4(db);
      await db.execAsync("PRAGMA user_version = 4");
    });
    currentVersion = 4;
  }
  if (currentVersion < 5) {
    await db.withTransactionAsync(async () => {
      await migrateToV5(db);
      await db.execAsync("PRAGMA user_version = 5");
    });
    currentVersion = 5;
  }
  if (currentVersion < 6) {
    await db.withTransactionAsync(async () => {
      await migrateToV6(db);
      await db.execAsync("PRAGMA user_version = 6");
    });
    currentVersion = 6;
  }
  if (currentVersion < 7) {
    await db.withTransactionAsync(async () => {
      await migrateToV7(db);
      await db.execAsync("PRAGMA user_version = 7");
    });
    currentVersion = 7;
  }
  if (currentVersion < 8) {
    await db.withTransactionAsync(async () => {
      await migrateToV8(db);
      await db.execAsync("PRAGMA user_version = 8");
    });
    currentVersion = 8;
  }
  if (currentVersion < 9) {
    await db.withTransactionAsync(async () => {
      await migrateToV9(db);
      await db.execAsync("PRAGMA user_version = 9");
    });
  }
  if (currentVersion < 10) {
    await db.withTransactionAsync(async () => {
      await migrateToV10(db);
      await db.execAsync("PRAGMA user_version = 10");
    });
  }
}

export async function getDatabase(): Promise<SQLiteDatabase> {
  if (database) return database;
  if (initializationPromise) return initializationPromise;

  initializationPromise = (async () => {
    const db = await SQLite.openDatabaseAsync(DATABASE_NAME);
    await db.execAsync("PRAGMA foreign_keys = ON");
    await db.execAsync("PRAGMA journal_mode = WAL");
    await runMigrations(db);
    database = db;
    return db;
  })();

  try {
    return await initializationPromise;
  } catch (error) {
    initializationPromise = null;
    throw error;
  }
}
