import type { Category } from "@/types/category.types";
import { getDatabase } from "../client";

type CategoryRow = Omit<Category, "isArchived"> & {
  isArchived: number;
};

function mapCategory(row: CategoryRow): Category {
  return {
    ...row,
    isArchived: Boolean(row.isArchived)
  };
}

export const categoryRepository = {
  async getAll(includeArchived = true): Promise<Category[]> {
    const db = await getDatabase();
    const rows = await db.getAllAsync<CategoryRow>(
      `SELECT * FROM categories
       WHERE deletedAt IS NULL
       ${includeArchived ? "" : "AND isArchived = 0"}
       ORDER BY type ASC, createdAt ASC`
    );
    return rows.map(mapCategory);
  },

  async getById(id: string): Promise<Category | null> {
    const db = await getDatabase();
    const row = await db.getFirstAsync<CategoryRow>(
      "SELECT * FROM categories WHERE id = ? AND deletedAt IS NULL",
      id
    );
    return row ? mapCategory(row) : null;
  },

  async create(category: Category): Promise<void> {
    const db = await getDatabase();
    await db.runAsync(
      `INSERT INTO categories (
        id, name, icon, color, type, isArchived,
        createdAt, updatedAt, deletedAt, version, syncStatus
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      category.id,
      category.name,
      category.icon,
      category.color,
      category.type,
      category.isArchived ? 1 : 0,
      category.createdAt,
      category.updatedAt,
      category.deletedAt,
      category.version,
      category.syncStatus
    );
  },

  async update(category: Category): Promise<void> {
    const db = await getDatabase();
    await db.runAsync(
      `UPDATE categories SET
        name = ?, icon = ?, color = ?, type = ?,
        isArchived = ?, updatedAt = ?, version = ?, syncStatus = ?
       WHERE id = ? AND deletedAt IS NULL`,
      category.name,
      category.icon,
      category.color,
      category.type,
      category.isArchived ? 1 : 0,
      category.updatedAt,
      category.version,
      category.syncStatus,
      category.id
    );
  },

  async archive(id: string, updatedAt: string): Promise<void> {
    const db = await getDatabase();
    await db.runAsync(
      `UPDATE categories
       SET isArchived = 1, updatedAt = ?,
           version = version + 1, syncStatus = 'pending'
       WHERE id = ? AND deletedAt IS NULL`,
      updatedAt,
      id
    );
  },

  async restore(id: string, updatedAt: string): Promise<void> {
    const db = await getDatabase();
    await db.runAsync(
      `UPDATE categories
       SET isArchived = 0, updatedAt = ?,
           version = version + 1, syncStatus = 'pending'
       WHERE id = ? AND deletedAt IS NULL`,
      updatedAt,
      id
    );
  },

  async deleteArchived(id: string): Promise<void> {
    const db = await getDatabase();
    await db.runAsync(
      `DELETE FROM categories
       WHERE id = ? AND isArchived = 1 AND deletedAt IS NULL`,
      id
    );
  }
};