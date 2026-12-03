import type { BillReminder, RepeatFrequency } from "./bill-reminder.types";
import {
  scheduleLocalNotification,
  cancelNotifications,
  getScheduledNotifications
} from "./notification.service";
import { billReminderRepository } from "./bill-reminder.repository";
import { notificationInboxRepository } from "./notification-inbox.repository";

type ReminderNotification = {
  date: Date;
  kind: "due" | "advance";
};

const schedulingTasks = new Map<string, Promise<void>>();

function addMonthsClamped(date: Date, months: number, preferredDay: number): Date {
  const result = new Date(date);
  result.setDate(1);
  result.setMonth(result.getMonth() + months);
  const lastDay = new Date(result.getFullYear(), result.getMonth() + 1, 0).getDate();
  result.setDate(Math.min(preferredDay, lastDay));
  return result;
}

function nextDate(
  date: Date,
  frequency: RepeatFrequency,
  anchorMonth: number,
  anchorDay: number
): Date {
  const next = new Date(date);

  if (frequency === "daily") next.setDate(next.getDate() + 1);
  if (frequency === "weekly") next.setDate(next.getDate() + 7);
  if (frequency === "monthly") {
    return addMonthsClamped(date, 1, anchorDay);
  }
  if (frequency === "yearly") {
    const year = date.getFullYear() + 1;
    const lastDay = new Date(year, anchorMonth + 1, 0).getDate();
    return new Date(
      year,
      anchorMonth,
      Math.min(anchorDay, lastDay),
      date.getHours(),
      date.getMinutes(),
      0,
      0
    );
  }

  return next;
}

function getReminderDates(reminder: BillReminder): ReminderNotification[] {
  const [year, month, day] = reminder.dueDate.split("-").map(Number);
  const [hours, minutes] = reminder.reminderTime.split(":").map(Number);

  const now = Date.now();
  const dates: ReminderNotification[] = [];
  const anchorMonth = month - 1;
  const anchorDay = day;
  const supportsAdvance = ["once", "monthly", "yearly"].includes(
    reminder.repeatFrequency
  );
  const count = reminder.repeatFrequency === "once"
    ? 1
    : reminder.repeatFrequency === "yearly" ? 5 : 12;

  let due = new Date(year, anchorMonth, anchorDay, hours, minutes, 0, 0);

  if (reminder.repeatFrequency !== "once") {
    let attempts = 0;
    while (due.getTime() <= now && attempts < 100000) {
      due = nextDate(due, reminder.repeatFrequency, anchorMonth, anchorDay);
      attempts++;
    }
  }

  for (let i = 0; i < count; i++) {
    if (due.getTime() > now) {
      dates.push({ date: new Date(due), kind: "due" });
    }

    if (supportsAdvance && reminder.remindBeforeDays > 0) {
      const advance = new Date(due);
      advance.setDate(advance.getDate() - reminder.remindBeforeDays);

      if (advance.getTime() > now) {
        dates.push({ date: advance, kind: "advance" });
      }
    }

    if (reminder.repeatFrequency === "once") break;
    due = nextDate(due, reminder.repeatFrequency, anchorMonth, anchorDay);
  }

  return dates.sort((a, b) => a.date.getTime() - b.date.getTime());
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

async function scheduleBillReminderInternal(reminder: BillReminder): Promise<void> {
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
    for (const item of dates) {
      const amount = `₹${(reminder.amount / 100).toFixed(2)}`;
      const title = item.kind === "due"
        ? `Bill due: ${reminder.title}`
        : `Upcoming bill: ${reminder.title}`;
      const body = item.kind === "due"
        ? `Your bill of ${amount} is due today.`
        : `Your bill of ${amount} is due in ${reminder.remindBeforeDays} day(s).`;
      const data = {
        type: "bill",
        reminderId: reminder.id,
        notificationKind: item.kind
      };

      const notificationId = await scheduleLocalNotification({
        title,
        body,
        date: item.date,
        data
      });

      ids.push(notificationId);

      await notificationInboxRepository.createScheduled({
        notificationId,
        type: "bill",
        title,
        body,
        data,
        scheduledFor: item.date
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

export function scheduleBillReminder(reminder: BillReminder): Promise<void> {
  const existingTask = schedulingTasks.get(reminder.id);
  if (existingTask) return existingTask;

  const task = scheduleBillReminderInternal(reminder).finally(() => {
    schedulingTasks.delete(reminder.id);
  });

  schedulingTasks.set(reminder.id, task);
  return task;
}

export async function refreshBillReminderSchedules(): Promise<void> {
  const reminders = await billReminderRepository.getAll();
  const scheduled = await getScheduledNotifications();
  const scheduledIds = new Set(scheduled.map((item) => item.identifier));

  for (const reminder of reminders) {
    if (!reminder.isEnabled || reminder.repeatFrequency === "once") continue;

    const existingIds = getExistingIds(reminder.scheduledNotificationId);
    const hasPendingNotification = existingIds.some((id) => scheduledIds.has(id));

    if (!hasPendingNotification) {
      await scheduleBillReminder(reminder);
    }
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