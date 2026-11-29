
export type RepeatFrequency = "once" | "daily" | "weekly" | "monthly" | "yearly";

export type BillReminder = {
  id: string;
  title: string;
  amount: number;
  dueDate: string;
  reminderTime: string;
  remindBeforeDays: number;
  repeatFrequency: RepeatFrequency;
  isEnabled: boolean;
  scheduledNotificationId: string | null;
  lastNotifiedAt: string | null;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
  version: number;
  syncStatus: string;
};

export type CreateBillReminderInput = {
  title: string;
  amount: number;
  dueDate: string;
  reminderTime: string;
  remindBeforeDays: number;
  repeatFrequency: RepeatFrequency;
};
