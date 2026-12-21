import type { SQLiteDatabase } from "expo-sqlite";

export async function migrateToV9(db: SQLiteDatabase): Promise<void> {
  const columns = await db.getAllAsync<{ name: string }>("PRAGMA table_info(accounts)");
  const columnNames = new Set(columns.map((column) => column.name));

  if (!columnNames.has("showOnHome")) {
    await db.execAsync(
      "ALTER TABLE accounts ADD COLUMN showOnHome INTEGER NOT NULL DEFAULT 1"
    );
  }

  if (!columnNames.has("transactionPermission")) {
    await db.execAsync(
      "ALTER TABLE accounts ADD COLUMN transactionPermission TEXT NOT NULL DEFAULT 'full'"
    );
  }
}
