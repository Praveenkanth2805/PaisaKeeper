import type { SQLiteDatabase } from "expo-sqlite";

export async function migrateToV10(db: SQLiteDatabase): Promise<void> {
  const columns = await db.getAllAsync<{ name: string }>("PRAGMA table_info(accounts)");
  const names = new Set(columns.map((column) => column.name));

  if (!names.has("showInAccountList")) {
    await db.execAsync("ALTER TABLE accounts ADD COLUMN showInAccountList INTEGER NOT NULL DEFAULT 1");
  }
  if (!names.has("showInTransactionHistory")) {
    await db.execAsync("ALTER TABLE accounts ADD COLUMN showInTransactionHistory INTEGER NOT NULL DEFAULT 1");
  }
  if (!names.has("showInReports")) {
    await db.execAsync("ALTER TABLE accounts ADD COLUMN showInReports INTEGER NOT NULL DEFAULT 1");
  }
}
