import type { SQLiteDatabase } from "expo-sqlite";

export async function migrateToV8(db: SQLiteDatabase): Promise<void> {
  await db.execAsync(`
    CREATE TABLE notification_inbox_new (
      id TEXT PRIMARY KEY NOT NULL,
      notificationId TEXT,
      type TEXT NOT NULL,
      title TEXT NOT NULL,
      body TEXT NOT NULL,
      data TEXT,
      scheduledFor TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'scheduled'
        CHECK (status IN ('scheduled', 'delivered', 'cancelled', 'missed')),
      createdAt TEXT NOT NULL,
      deliveredAt TEXT,
      readAt TEXT
    );

    INSERT INTO notification_inbox_new (
      id, notificationId, type, title, body, data,
      scheduledFor, status, createdAt, deliveredAt, readAt
    )
    SELECT
      id, notificationId, type, title, body, data,
      scheduledFor, status, createdAt, deliveredAt, readAt
    FROM notification_inbox;

    DROP TABLE notification_inbox;
    ALTER TABLE notification_inbox_new RENAME TO notification_inbox;

    CREATE INDEX idx_notification_inbox_status
      ON notification_inbox(status, scheduledFor);

    CREATE INDEX idx_notification_inbox_read
      ON notification_inbox(readAt, deliveredAt);
  `);
}
