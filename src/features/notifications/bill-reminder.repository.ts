
import { getDatabase } from "@/database/client";
import type { BillReminder, CreateBillReminderInput } from "./bill-reminder.types";

export const billReminderRepository = {
  async getAll(): Promise<BillReminder[]> {
    const db = await getDatabase();
    return db.getAllAsync<BillReminder>(
      "SELECT * FROM bill_reminders WHERE deletedAt IS NULL ORDER BY dueDate ASC"
    );
  },

  async getById(id: string): Promise<BillReminder | null> {
    const db = await getDatabase();
    return db.getFirstAsync<BillReminder>(
      "SELECT * FROM bill_reminders WHERE id = ? AND deletedAt IS NULL",
      [id]
    );
  },

  async create(input: CreateBillReminderInput): Promise<string> {
    const db = await getDatabase();
    const id = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    const now = new Date().toISOString();

    await db.runAsync(
      `INSERT INTO bill_reminders (
        id, title, amount, dueDate, reminderTime, remindBeforeDays,
        repeatFrequency, isEnabled, scheduledNotificationId,
        lastNotifiedAt, createdAt, updatedAt, deletedAt, version, syncStatus
      ) VALUES (?, ?, ?, ?, ?, ?, ?, 1, NULL, NULL, ?, ?, NULL, 1, 'pending')`,
      [
        id,
        input.title.trim(),
        input.amount,
        input.dueDate,
        input.reminderTime,
        input.remindBeforeDays,
        input.repeatFrequency,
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
           updatedAt = ?, version = version + 1, syncStatus = 'pending'
       WHERE id = ? AND deletedAt IS NULL`,
      [
        input.title.trim(),
        input.amount,
        input.dueDate,
        input.reminderTime,
        input.remindBeforeDays,
        input.repeatFrequency,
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
