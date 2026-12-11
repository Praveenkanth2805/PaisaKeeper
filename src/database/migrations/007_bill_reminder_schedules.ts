import type { SQLiteDatabase } from "expo-sqlite";

export async function migrateToV7(db: SQLiteDatabase): Promise<void> {
  await db.execAsync(`
    CREATE TABLE bill_reminders_new (
      id TEXT PRIMARY KEY NOT NULL,
      title TEXT NOT NULL,
      amount INTEGER NOT NULL CHECK (amount >= 0),
      dueDate TEXT,
      reminderTime TEXT NOT NULL DEFAULT '09:00',
      remindBeforeDays INTEGER NOT NULL DEFAULT 1,
      repeatFrequency TEXT NOT NULL DEFAULT 'once'
        CHECK (repeatFrequency IN ('once', 'multiple', 'daily', 'weekly', 'monthly', 'yearly')),
      selectedDates TEXT,
      selectedWeekdays TEXT,
      selectedMonthDays TEXT,
      isEnabled INTEGER NOT NULL DEFAULT 1,
      scheduledNotificationId TEXT,
      lastNotifiedAt TEXT,
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL,
      deletedAt TEXT,
      version INTEGER NOT NULL DEFAULT 1,
      syncStatus TEXT NOT NULL DEFAULT 'pending'
    );

    INSERT INTO bill_reminders_new (
      id, title, amount, dueDate, reminderTime, remindBeforeDays,
      repeatFrequency, isEnabled, scheduledNotificationId,
      lastNotifiedAt, createdAt, updatedAt, deletedAt, version, syncStatus
    )
    SELECT
      id, title, amount, dueDate, reminderTime, remindBeforeDays,
      repeatFrequency, isEnabled, scheduledNotificationId,
      lastNotifiedAt, createdAt, updatedAt, deletedAt, version, syncStatus
    FROM bill_reminders;

    DROP TABLE bill_reminders;
    ALTER TABLE bill_reminders_new RENAME TO bill_reminders;

    CREATE INDEX IF NOT EXISTS idx_bill_reminders_due_date
      ON bill_reminders(dueDate);

    CREATE INDEX IF NOT EXISTS idx_bill_reminders_enabled
      ON bill_reminders(isEnabled, deletedAt);
  `);
}