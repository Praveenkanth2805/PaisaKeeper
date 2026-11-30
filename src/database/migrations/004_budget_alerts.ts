import type { SQLiteDatabase } from "expo-sqlite";

export async function migrateToV4(db: SQLiteDatabase): Promise<void> {
  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS budget_alert_history (
      id TEXT PRIMARY KEY NOT NULL,
      budgetId TEXT NOT NULL,
      month TEXT NOT NULL,
      threshold INTEGER NOT NULL CHECK(threshold IN (80, 90, 100)),
      createdAt TEXT NOT NULL,
      UNIQUE(budgetId, month, threshold)
    );

    CREATE INDEX IF NOT EXISTS idx_budget_alert_history_month
    ON budget_alert_history(month, budgetId);
  `);
}
