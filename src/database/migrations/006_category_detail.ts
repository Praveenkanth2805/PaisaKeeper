import type { SQLiteDatabase } from "expo-sqlite";

export async function migrateToV6(db: SQLiteDatabase): Promise<void> {
  await db.execAsync(`
    ALTER TABLE transactions ADD COLUMN categoryDetail TEXT;
  `);
}