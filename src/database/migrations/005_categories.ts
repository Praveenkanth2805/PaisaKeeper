import type { SQLiteDatabase } from "expo-sqlite";
import { ALL_CATEGORIES } from "@/constants/categories";

export async function migrateToV5(db: SQLiteDatabase): Promise<void> {
  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS categories (
      id TEXT PRIMARY KEY NOT NULL,
      name TEXT NOT NULL,
      icon TEXT NOT NULL,
      color TEXT NOT NULL,
      type TEXT NOT NULL CHECK(type IN ('income', 'expense')),
      isArchived INTEGER NOT NULL DEFAULT 0,
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL,
      deletedAt TEXT,
      version INTEGER NOT NULL DEFAULT 1,
      syncStatus TEXT NOT NULL DEFAULT 'pending'
    );

    ALTER TABLE transactions ADD COLUMN categoryName TEXT;
    ALTER TABLE transactions ADD COLUMN categoryIcon TEXT;
    ALTER TABLE transactions ADD COLUMN categoryColor TEXT;
  `);

  const now = new Date().toISOString();

  for (const category of ALL_CATEGORIES) {
    await db.runAsync(
      `INSERT OR IGNORE INTO categories (
        id, name, icon, color, type, isArchived,
        createdAt, updatedAt, deletedAt, version, syncStatus
      ) VALUES (?, ?, ?, ?, ?, 0, ?, ?, NULL, 1, 'pending')`,
      category.id,
      category.name,
      category.icon,
      category.color,
      category.type,
      now,
      now
    );
  }

  await db.execAsync(`
    UPDATE transactions
    SET
      categoryName = (
        SELECT name FROM categories WHERE categories.id = transactions.categoryId
      ),
      categoryIcon = (
        SELECT icon FROM categories WHERE categories.id = transactions.categoryId
      ),
      categoryColor = (
        SELECT color FROM categories WHERE categories.id = transactions.categoryId
      )
    WHERE categoryId IS NOT NULL;

    CREATE INDEX IF NOT EXISTS idx_categories_type
    ON categories(type, isArchived);

    CREATE UNIQUE INDEX IF NOT EXISTS idx_categories_unique_active_name
    ON categories(type, name COLLATE NOCASE)
    WHERE isArchived = 0 AND deletedAt IS NULL;
  `);
}