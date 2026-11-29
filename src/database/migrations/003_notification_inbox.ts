import type { SQLiteDatabase } from "expo-sqlite";

export async function migrateToV3(db: SQLiteDatabase): Promise<void> {
  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS notification_inbox (
      id TEXT PRIMARY KEY NOT NULL,
      notificationId TEXT,
      type TEXT NOT NULL,
      title TEXT NOT NULL,
      body TEXT NOT NULL,
      data TEXT,
      scheduledFor TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'scheduled'
        CHECK (status IN ('scheduled', 'delivered', 'cancelled')),
      createdAt TEXT NOT NULL,
      deliveredAt TEXT,
      readAt TEXT
    );

    CREATE INDEX IF NOT EXISTS idx_notification_inbox_status
    ON notification_inbox(status, scheduledFor);

    CREATE INDEX IF NOT EXISTS idx_notification_inbox_read
    ON notification_inbox(readAt, deliveredAt);
  `);
}