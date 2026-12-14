import { getDatabase } from "@/database/client";
import type {
  InboxNotification,
  CreateInboxNotificationInput
} from "./notification-inbox.types";

export const notificationInboxRepository = {
  async createScheduled(input: CreateInboxNotificationInput): Promise<string> {
    const db = await getDatabase();
    const id = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    const now = new Date().toISOString();

    await db.runAsync(
      `INSERT INTO notification_inbox (
        id, notificationId, type, title, body, data,
        scheduledFor, status, createdAt, deliveredAt, readAt
      ) VALUES (?, ?, ?, ?, ?, ?, ?, 'scheduled', ?, NULL, NULL)`,
      [
        id,
        input.notificationId,
        input.type,
        input.title,
        input.body,
        input.data ? JSON.stringify(input.data) : null,
        input.scheduledFor.toISOString(),
        now
      ]
    );

    return id;
  },


async createDelivered(input: CreateInboxNotificationInput): Promise<string> {
  const db = await getDatabase();
  const id = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  const now = new Date().toISOString();

  await db.runAsync(
    `INSERT INTO notification_inbox (
      id, notificationId, type, title, body, data,
      scheduledFor, status, createdAt, deliveredAt, readAt
    ) VALUES (?, ?, ?, ?, ?, ?, ?, 'delivered', ?, ?, NULL)`,
    [
      id,
      input.notificationId,
      input.type,
      input.title,
      input.body,
      input.data ? JSON.stringify(input.data) : null,
      now,
      now,
      now
    ]
  );

  return id;
},


  async getAll(): Promise<InboxNotification[]> {
    const db = await getDatabase();
    return db.getAllAsync<InboxNotification>(
      `SELECT * FROM notification_inbox
       WHERE status IN ('scheduled', 'delivered', 'missed')
       ORDER BY
         CASE WHEN status = 'delivered' THEN 0 ELSE 1 END,
         COALESCE(deliveredAt, scheduledFor) DESC`
    );
  },

  async getUnreadCount(): Promise<number> {
    const db = await getDatabase();
    const result = await db.getFirstAsync<{ count: number }>(
      `SELECT COUNT(*) AS count FROM notification_inbox
       WHERE status = 'delivered' AND readAt IS NULL`
    );
    return result?.count ?? 0;
  },

  async markDeliveredByNotificationId(notificationId: string): Promise<void> {
    const db = await getDatabase();
    await db.runAsync(
      `UPDATE notification_inbox
       SET status = 'delivered', deliveredAt = COALESCE(deliveredAt, ?)
       WHERE notificationId = ? AND status = 'scheduled'`,
      [new Date().toISOString(), notificationId]
    );
  },

  async markDeliveredByInboxId(id: string): Promise<void> {
    const db = await getDatabase();
    await db.runAsync(
      `UPDATE notification_inbox
       SET status = 'delivered', deliveredAt = COALESCE(deliveredAt, ?)
       WHERE id = ? AND status = 'scheduled'`,
      [new Date().toISOString(), id]
    );
  },

  async reconcileBillReminderStatuses(
    scheduledIds: string[],
    presentedIds: string[]
  ): Promise<void> {
    const db = await getDatabase();
    const now = new Date().toISOString();
    const presented = [...new Set(presentedIds)];
    const active = [...new Set([...scheduledIds, ...presented])];

    if (presented.length > 0) {
      const placeholders = presented.map(() => "?").join(",");
      await db.runAsync(
        `UPDATE notification_inbox
         SET status = 'delivered', deliveredAt = COALESCE(deliveredAt, ?)
         WHERE type = 'bill' AND status = 'scheduled'
           AND notificationId IN (${placeholders})`,
        [now, ...presented]
      );
    }

    const exclusion = active.length > 0
      ? `AND notificationId IS NOT NULL AND notificationId NOT IN (${active.map(() => "?").join(",")})`
      : "AND notificationId IS NOT NULL";

    await db.runAsync(
      `UPDATE notification_inbox
       SET status = 'missed'
       WHERE type = 'bill'
         AND status = 'scheduled'
         AND scheduledFor < ?
         ${exclusion}`,
      [now, ...active]
    );
  },

  async markRead(id: string): Promise<void> {
    const db = await getDatabase();
    await db.runAsync(
      `UPDATE notification_inbox SET readAt = ?
       WHERE id = ? AND status = 'delivered' AND readAt IS NULL`,
      [new Date().toISOString(), id]
    );
  },

  async markAllRead(): Promise<void> {
    const db = await getDatabase();
    await db.runAsync(
      `UPDATE notification_inbox SET readAt = ?
       WHERE status = 'delivered' AND readAt IS NULL`,
      [new Date().toISOString()]
    );
  },

  async cancelByNotificationIds(notificationIds: string[]): Promise<void> {
    if (notificationIds.length === 0) return;
    const db = await getDatabase();
    const placeholders = notificationIds.map(() => "?").join(",");
    await db.runAsync(
      `UPDATE notification_inbox SET status = 'cancelled'
       WHERE notificationId IN (${placeholders}) AND status = 'scheduled'`,
      notificationIds
    );
  }
};