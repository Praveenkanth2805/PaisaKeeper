import type { SQLiteDatabase } from 'expo-sqlite';
import { INITIAL_SCHEMA_SQL } from '../schema';

export async function migrateToV1(db: SQLiteDatabase): Promise<void> {
  await db.execAsync(INITIAL_SCHEMA_SQL);
}