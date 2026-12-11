import { getDatabase } from "@/database/client";

export type NotificationPreferences = {
  notificationsEnabled: boolean;
  billRemindersEnabled: boolean;
  budgetAlertsEnabled: boolean;
  savingsRemindersEnabled: boolean;
  recurringRemindersEnabled: boolean;
};

export const notificationPreferencesRepository = {
  async get(): Promise<NotificationPreferences> {
    const db = await getDatabase();
    const row = await db.getFirstAsync<{
      notificationsEnabled: number;
      billRemindersEnabled: number;
      budgetAlertsEnabled: number;
      savingsRemindersEnabled: number;
      recurringRemindersEnabled: number;
    }>(
      `SELECT notificationsEnabled, billRemindersEnabled,
        budgetAlertsEnabled, savingsRemindersEnabled,
        recurringRemindersEnabled
       FROM notification_preferences WHERE id = 1`
    );

    if (!row) {
      throw new Error("Notification preferences are not initialized.");
    }

    return {
      notificationsEnabled: row.notificationsEnabled === 1,
      billRemindersEnabled: row.billRemindersEnabled === 1,
      budgetAlertsEnabled: row.budgetAlertsEnabled === 1,
      savingsRemindersEnabled: row.savingsRemindersEnabled === 1,
      recurringRemindersEnabled: row.recurringRemindersEnabled === 1
    };
  },

  async updateNotificationsEnabled(enabled: boolean): Promise<void> {
    const db = await getDatabase();
    await db.runAsync(
      `UPDATE notification_preferences
       SET notificationsEnabled = ?, updatedAt = ?
       WHERE id = 1`,
      [enabled ? 1 : 0, new Date().toISOString()]
    );
  },

  async updateBudgetAlertsEnabled(enabled: boolean): Promise<void> {
    const db = await getDatabase();
    await db.runAsync(
      `UPDATE notification_preferences
       SET budgetAlertsEnabled = ?, updatedAt = ?
       WHERE id = 1`,
      [enabled ? 1 : 0, new Date().toISOString()]
    );
  }
};
