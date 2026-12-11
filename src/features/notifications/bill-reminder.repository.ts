import { getDatabase } from "@/database/client";
import type { BillReminder, CreateBillReminderInput } from "./bill-reminder.types";

type ReminderRow = Omit<
  BillReminder,
  "selectedDates" | "selectedWeekdays" | "selectedMonthDays"
> & {
  selectedDates: string | null;
  selectedWeekdays: string | null;
  selectedMonthDays: string | null;
};

function parseArray<T>(value: string | null): T[] {
  if (!value) return [];

  try {
    const parsed: unknown = JSON.parse(value);
    return Array.isArray(parsed) ? parsed as T[] : [];
  } catch {
    return [];
  }
}

function mapReminder(row: ReminderRow): BillReminder {
  return {
    ...row,
    selectedDates: parseArray<string>(row.selectedDates),
    selectedWeekdays: parseArray<number>(row.selectedWeekdays),
    selectedMonthDays: parseArray<number>(row.selectedMonthDays),
    isEnabled: Boolean(row.isEnabled)
  };
}

export const billReminderRepository = {
  async getAll(): Promise<BillReminder[]> {
    const db = await getDatabase();
    const rows = await db.getAllAsync<ReminderRow>(
      `SELECT * FROM bill_reminders
       WHERE deletedAt IS NULL
       ORDER BY COALESCE(dueDate, '9999-12-31') ASC`
    );

    return rows.map(mapReminder);
  },

  async getById(id: string): Promise<BillReminder | null> {
    const db = await getDatabase();
    const row = await db.getFirstAsync<ReminderRow>(
      "SELECT * FROM bill_reminders WHERE id = ? AND deletedAt IS NULL",
      [id]
    );

    return row ? mapReminder(row) : null;
  },

  async create(input: CreateBillReminderInput): Promise<string> {
    const db = await getDatabase();
    const id = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    const now = new Date().toISOString();

    await db.runAsync(
      `INSERT INTO bill_reminders (
        id, title, amount, dueDate, reminderTime, remindBeforeDays,
        repeatFrequency, selectedDates, selectedWeekdays, selectedMonthDays,
        isEnabled, scheduledNotificationId, lastNotifiedAt,
        createdAt, updatedAt, deletedAt, version, syncStatus
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, NULL, NULL, ?, ?, NULL, 1, 'pending')`,
      [
        id,
        input.title.trim(),
        input.amount,
        input.dueDate,
        input.reminderTime,
        input.remindBeforeDays,
        input.repeatFrequency,
        JSON.stringify(input.selectedDates ?? []),
        JSON.stringify(input.selectedWeekdays ?? []),
        JSON.stringify(input.selectedMonthDays ?? []),
        now,
        now
      ]
    );

    return id;
  },

  async update(id: string, input: CreateBillReminderInput): Promise<void> {
    const db = await getDatabase();

    await db.runAsync(
      `UPDATE bill_reminders
       SET title = ?, amount = ?, dueDate = ?, reminderTime = ?,
           remindBeforeDays = ?, repeatFrequency = ?,
           selectedDates = ?, selectedWeekdays = ?, selectedMonthDays = ?,
           updatedAt = ?, version = version + 1, syncStatus = 'pending'
       WHERE id = ? AND deletedAt IS NULL`,
      [
        input.title.trim(),
        input.amount,
        input.dueDate,
        input.reminderTime,
        input.remindBeforeDays,
        input.repeatFrequency,
        JSON.stringify(input.selectedDates ?? []),
        JSON.stringify(input.selectedWeekdays ?? []),
        JSON.stringify(input.selectedMonthDays ?? []),
        new Date().toISOString(),
        id
      ]
    );
  },

  async updateScheduleId(id: string, notificationIds: string[]): Promise<void> {
    const db = await getDatabase();
    await db.runAsync(
      "UPDATE bill_reminders SET scheduledNotificationId = ?, updatedAt = ? WHERE id = ?",
      [JSON.stringify(notificationIds), new Date().toISOString(), id]
    );
  },

  async setEnabled(id: string, enabled: boolean): Promise<void> {
    const db = await getDatabase();
    await db.runAsync(
      "UPDATE bill_reminders SET isEnabled = ?, updatedAt = ? WHERE id = ?",
      [enabled ? 1 : 0, new Date().toISOString(), id]
    );
  },

  async delete(id: string): Promise<void> {
    const db = await getDatabase();
    const now = new Date().toISOString();

    await db.runAsync(
      "UPDATE bill_reminders SET deletedAt = ?, updatedAt = ?, isEnabled = 0 WHERE id = ?",
      [now, now, id]
    );
  }
};