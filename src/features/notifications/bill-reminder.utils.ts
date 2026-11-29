import type { BillReminder, RepeatFrequency } from "./bill-reminder.types";
import { scheduleLocalNotification, cancelNotifications } from "./notification.service";
import { billReminderRepository } from "./bill-reminder.repository";
import { notificationInboxRepository } from "./notification-inbox.repository";

function addMonthsClamped(date: Date, months: number): Date {
  const result = new Date(date);
  const originalDay = date.getDate();
  result.setDate(1);
  result.setMonth(result.getMonth() + months);
  const lastDay = new Date(
    result.getFullYear(),
    result.getMonth() + 1,
    0
  ).getDate();
  result.setDate(Math.min(originalDay, lastDay));
  return result;
}

function nextDate(date: Date, frequency: RepeatFrequency): Date {
  const next = new Date(date);

  if (frequency === "daily") next.setDate(next.getDate() + 1);
  if (frequency === "weekly") next.setDate(next.getDate() + 7);
  if (frequency === "monthly") return addMonthsClamped(date, 1);

  if (frequency === "yearly") {
    const month = date.getMonth();
    const day = date.getDate();
    next.setFullYear(next.getFullYear() + 1);

    if (next.getMonth() !== month) {
      next.setDate(0);
    } else {
      next.setDate(day);
    }
  }

  return next;
}

function getReminderDates(reminder: BillReminder): Date[] {
  const [year, month, day] = reminder.dueDate.split("-").map(Number);
  const [hours, minutes] = reminder.reminderTime.split(":").map(Number);

  const dates: Date[] = [];
  let due = new Date(year, month - 1, day, hours, minutes, 0, 0);
  const count = reminder.repeatFrequency === "once"
    ? 1
    : reminder.repeatFrequency === "yearly" ? 5 : 12;

  for (let i = 0; i < count; i++) {
    const notificationDate = new Date(due);
    notificationDate.setDate(
      notificationDate.getDate() - reminder.remindBeforeDays
    );

    if (notificationDate.getTime() > Date.now()) {
      dates.push(notificationDate);
    }

    if (reminder.repeatFrequency === "once") break;
    due = nextDate(due, reminder.repeatFrequency);
  }

  return dates;
}

function getExistingIds(value: string | null): string[] {
  if (!value) return [];
  try {
    const parsed: unknown = JSON.parse(value);
    return Array.isArray(parsed)
      ? parsed.filter((id): id is string => typeof id === "string")
      : [value];
  } catch {
    return [value];
  }
}

export async function scheduleBillReminder(reminder: BillReminder): Promise<void> {
  if (!reminder.isEnabled) return;

  const existingIds = getExistingIds(reminder.scheduledNotificationId);
  if (existingIds.length) {
    await cancelNotifications(existingIds);
    await notificationInboxRepository.cancelByNotificationIds(existingIds);
  }

  await billReminderRepository.updateScheduleId(reminder.id, []);

  const dates = getReminderDates(reminder);
  const ids: string[] = [];

  try {
    for (const date of dates) {
      const title = `Bill reminder: ${reminder.title}`;
      const body = `Your bill of ₹${(reminder.amount / 100).toFixed(2)} is due soon.`;
      const data = { type: "bill", reminderId: reminder.id };

      const notificationId = await scheduleLocalNotification({
        title,
        body,
        date,
        data
      });

      ids.push(notificationId);

      await notificationInboxRepository.createScheduled({
        notificationId,
        type: "bill",
        title,
        body,
        data,
        scheduledFor: date
      });
    }

    await billReminderRepository.updateScheduleId(reminder.id, ids);
  } catch (error) {
    if (ids.length) {
      await cancelNotifications(ids);
      await notificationInboxRepository.cancelByNotificationIds(ids);
    }
    await billReminderRepository.updateScheduleId(reminder.id, []);
    throw error;
  }
}

export async function cancelBillReminder(reminder: BillReminder): Promise<void> {
  const ids = getExistingIds(reminder.scheduledNotificationId);
  if (ids.length) {
    await cancelNotifications(ids);
    await notificationInboxRepository.cancelByNotificationIds(ids);
  }
  await billReminderRepository.updateScheduleId(reminder.id, []);
}