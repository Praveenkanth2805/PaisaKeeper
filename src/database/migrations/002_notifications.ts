import type { SQLiteDatabase } from "expo-sqlite";

export async function migrateToV2(db: SQLiteDatabase): Promise<void> {
  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS notification_preferences (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      notificationsEnabled INTEGER NOT NULL DEFAULT 1,
      billRemindersEnabled INTEGER NOT NULL DEFAULT 1,
      budgetAlertsEnabled INTEGER NOT NULL DEFAULT 1,
      savingsRemindersEnabled INTEGER NOT NULL DEFAULT 1,
      recurringRemindersEnabled INTEGER NOT NULL DEFAULT 1,
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS bill_reminders (
      id TEXT PRIMARY KEY NOT NULL,
      title TEXT NOT NULL,
      amount INTEGER NOT NULL CHECK (amount >= 0),
      dueDate TEXT NOT NULL,
      reminderTime TEXT NOT NULL DEFAULT '09:00',
      remindBeforeDays INTEGER NOT NULL DEFAULT 1,
      repeatFrequency TEXT NOT NULL DEFAULT 'once'
        CHECK (repeatFrequency IN ('once', 'daily', 'weekly', 'monthly', 'yearly')),
      isEnabled INTEGER NOT NULL DEFAULT 1,
      scheduledNotificationId TEXT,
      lastNotifiedAt TEXT,
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL,
      deletedAt TEXT,
      version INTEGER NOT NULL DEFAULT 1,
      syncStatus TEXT NOT NULL DEFAULT 'pending'
    );

    CREATE INDEX IF NOT EXISTS idx_bill_reminders_due_date
    ON bill_reminders(dueDate);

    CREATE INDEX IF NOT EXISTS idx_bill_reminders_enabled
    ON bill_reminders(isEnabled, deletedAt);

    INSERT OR IGNORE INTO notification_preferences (
      id,
      notificationsEnabled,
      billRemindersEnabled,
      budgetAlertsEnabled,
      savingsRemindersEnabled,
      recurringRemindersEnabled,
      createdAt,
      updatedAt
    ) VALUES (
      1, 1, 1, 1, 1, 1,
      datetime('now'),
      datetime('now')
    );
  `);
}