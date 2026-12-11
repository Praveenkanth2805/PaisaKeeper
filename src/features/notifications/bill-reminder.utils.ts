
import type { BillReminder, RepeatFrequency } from "./bill-reminder.types";
import {
  scheduleLocalNotification,
  cancelNotifications,
  getScheduledNotifications
} from "./notification.service";
import { billReminderRepository } from "./bill-reminder.repository";
import { notificationInboxRepository } from "./notification-inbox.repository";
import type { InboxNotification } from "./notification-inbox.types";
import { getDatabase } from "@/database/client";

type ReminderNotification = {
  date: Date;
  kind: "due" | "advance";
};

type NotificationData = {
  type?: string;
  reminderId?: string;
  notificationKind?: "due" | "advance";
  occurrenceKey?: string;
};

const schedulingTasks = new Map<string, Promise<void>>();

function runWithReminderLock<T>(
  reminderId: string,
  task: () => Promise<T>
): Promise<T> {
  const previous = schedulingTasks.get(reminderId) ?? Promise.resolve();
  const current = previous.catch(() => undefined).then(task);
  const queued = current.then(() => undefined, () => undefined);
  schedulingTasks.set(reminderId, queued);

  return current.finally(() => {
    if (schedulingTasks.get(reminderId) === queued) {
      schedulingTasks.delete(reminderId);
    }
  });
}

function addMonthsClamped(date: Date, months: number, preferredDay: number): Date {
  const result = new Date(date);
  result.setDate(1);
  result.setMonth(result.getMonth() + months);
  const lastDay = new Date(result.getFullYear(), result.getMonth() + 1, 0).getDate();
  result.setDate(Math.min(preferredDay, lastDay));
  return result;
}

function getReminderDates(reminder: BillReminder): ReminderNotification[] {
  const [hours, minutes] = reminder.reminderTime.split(":").map(Number);

  if (
    !Number.isInteger(hours) ||
    !Number.isInteger(minutes) ||
    hours < 0 || hours > 23 ||
    minutes < 0 || minutes > 59
  ) {
    return [];
  }

  const now = new Date();
  const dates: ReminderNotification[] = [];
  const supportsAdvance = ["once", "multiple", "monthly", "yearly"].includes(
    reminder.repeatFrequency
  );

  const createDate = (year: number, month: number, day: number): Date => {
    return new Date(year, month, day, hours, minutes, 0, 0);
  };

  const parseDate = (value: string): Date | null => {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
    if (!match) return null;

    const year = Number(match[1]);
    const month = Number(match[2]) - 1;
    const day = Number(match[3]);
    const date = createDate(year, month, day);

    if (
      date.getFullYear() !== year ||
      date.getMonth() !== month ||
      date.getDate() !== day
    ) {
      return null;
    }

    return date;
  };

  const addOccurrence = (due: Date) => {
    if (due.getTime() <= now.getTime()) return;

    dates.push({ date: new Date(due), kind: "due" });

    if (supportsAdvance && reminder.remindBeforeDays > 0) {
      const advance = new Date(due);
      advance.setDate(advance.getDate() - reminder.remindBeforeDays);

      if (advance.getTime() > now.getTime()) {
        dates.push({ date: advance, kind: "advance" });
      }
    }
  };

  if (reminder.repeatFrequency === "once") {
    if (!reminder.dueDate) return [];

    const due = parseDate(reminder.dueDate);
    if (due) addOccurrence(due);
  }

  if (reminder.repeatFrequency === "multiple") {
    for (const value of reminder.selectedDates ?? []) {
      const due = parseDate(value);
      if (due) addOccurrence(due);
    }
  }

  if (reminder.repeatFrequency === "daily") {
    const cursor = createDate(
      now.getFullYear(),
      now.getMonth(),
      now.getDate()
    );

    if (cursor.getTime() <= now.getTime()) {
      cursor.setDate(cursor.getDate() + 1);
    }

    for (let i = 0; i < 12; i++) {
      addOccurrence(cursor);
      cursor.setDate(cursor.getDate() + 1);
    }
  }

  if (reminder.repeatFrequency === "weekly") {
    const weekdays = new Set(reminder.selectedWeekdays ?? []);

    if (weekdays.size > 0) {
      const cursor = createDate(
        now.getFullYear(),
        now.getMonth(),
        now.getDate()
      );

      for (let i = 0; i < 370 && dates.filter(item => item.kind === "due").length < 12; i++) {
        if (
          weekdays.has(cursor.getDay()) &&
          cursor.getTime() > now.getTime()
        ) {
          addOccurrence(cursor);
        }

        cursor.setDate(cursor.getDate() + 1);
      }
    }
  }

if (reminder.repeatFrequency === "monthly") {
  const monthDays = [...new Set(reminder.selectedMonthDays ?? [])]
    .filter(day => Number.isInteger(day) && day >= 1 && day <= 31)
    .sort((a, b) => a - b);

  const scheduledDates = new Set<number>();
  let occurrenceCount = 0;

  for (let offset = 0; offset < 36 && occurrenceCount < 60; offset++) {
    const year = now.getFullYear();
    const month = now.getMonth() + offset;
    const monthStart = new Date(year, month, 1);
    const lastDay = new Date(
      monthStart.getFullYear(),
      monthStart.getMonth() + 1,
      0
    ).getDate();

    for (const day of monthDays) {
      const due = createDate(
        monthStart.getFullYear(),
        monthStart.getMonth(),
        Math.min(day, lastDay)
      );

      const timestamp = due.getTime();

      if (timestamp > now.getTime() && !scheduledDates.has(timestamp)) {
        scheduledDates.add(timestamp);
        addOccurrence(due);
        occurrenceCount++;

        if (occurrenceCount >= 60) break;
      }
    }
  }
}

  if (reminder.repeatFrequency === "yearly") {
    if (!reminder.dueDate) return [];

    const anchor = parseDate(reminder.dueDate);

    if (anchor) {
      const month = anchor.getMonth();
      const day = anchor.getDate();

      for (let offset = 0; offset < 6; offset++) {
        const year = now.getFullYear() + offset;
        const lastDay = new Date(year, month + 1, 0).getDate();
        const due = createDate(year, month, Math.min(day, lastDay));

        if (due.getTime() > now.getTime()) {
          addOccurrence(due);

          if (dates.filter(item => item.kind === "due").length >= 5) {
            break;
          }
        }
      }
    }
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

function parseNotificationData(value: unknown): NotificationData {
  if (!value || typeof value !== "object") return {};

  const data = value as Record<string, unknown>;

  return {
    type: typeof data.type === "string" ? data.type : undefined,
    reminderId: typeof data.reminderId === "string" ? data.reminderId : undefined,
    notificationKind:
      data.notificationKind === "due" || data.notificationKind === "advance"
        ? data.notificationKind
        : undefined,
    occurrenceKey:
      typeof data.occurrenceKey === "string" ? data.occurrenceKey : undefined
  };
}

function parseInboxData(value: string | null): NotificationData {
  if (!value) return {};

  try {
    return parseNotificationData(JSON.parse(value));
  } catch {
    return {};
  }
}

function getOccurrenceKey(
  reminderId: string,
  kind: "due" | "advance",
  date: Date
): string {
  return `${reminderId}:${kind}:${date.getTime()}`;
}

function getNotificationContent(reminder: BillReminder, item: ReminderNotification) {
  const amount = `₹${(reminder.amount / 100).toFixed(2)}`;
  const title = item.kind === "due"
    ? `Bill due: ${reminder.title}`
    : `Upcoming bill: ${reminder.title}`;
  const body = item.kind === "due"
    ? `Your bill of ${amount} is due today.`
    : `Your bill of ${amount} is due in ${reminder.remindBeforeDays} day(s).`;

  return { title, body };
}

async function createReminderNotification(
  reminder: BillReminder,
  item: ReminderNotification
): Promise<string> {
  const { title, body } = getNotificationContent(reminder, item);
  const data = {
    type: "bill",
    reminderId: reminder.id,
    notificationKind: item.kind,
    occurrenceKey: getOccurrenceKey(reminder.id, item.kind, item.date)
  };

  const notificationId = await scheduleLocalNotification({
    title,
    body,
    date: item.date,
    data
  });

  try {
    await notificationInboxRepository.createScheduled({
      notificationId,
      type: "bill",
      title,
      body,
      data,
      scheduledFor: item.date
    });
  } catch (error) {
    await cancelNotifications([notificationId]);
    throw error;
  }

  return notificationId;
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
      const notificationId = await createReminderNotification(reminder, item);
      ids.push(notificationId);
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
  return runWithReminderLock(reminder.id, () =>
    scheduleBillReminderInternal(reminder)
  );
}
export function withBillReminderLock<T>(
  reminderId: string,
  operation: (actions: {
    schedule: (reminder: BillReminder) => Promise<void>;
    cancel: (reminder: BillReminder) => Promise<void>;
  }) => Promise<T>
): Promise<T> {
  return runWithReminderLock(reminderId, () =>
    operation({
      schedule: scheduleBillReminderInternal,
      cancel: cancelBillReminderInternal
    })
  );
}

async function refreshReminderInternal(reminder: BillReminder): Promise<void> {
  if (!reminder.isEnabled || reminder.repeatFrequency === "once") return;

  const [scheduled, inboxRows] = await Promise.all([
    getScheduledNotifications(),
    notificationInboxRepository.getAll()
  ]);

  const inboxByNotificationId = new Map<string, InboxNotification>();

  for (const row of inboxRows) {
    if (row.notificationId) {
      inboxByNotificationId.set(row.notificationId, row);
    }
  }

  const storedIds = new Set(getExistingIds(reminder.scheduledNotificationId));
  const pendingIds: string[] = [];
  const existingKeys = new Set<string>();

  for (const request of scheduled) {
    const inboxRow = inboxByNotificationId.get(request.identifier);
    const requestData = parseNotificationData(request.content.data);
    const inboxData = parseInboxData(inboxRow?.data ?? null);
    const data = {
      ...inboxData,
      ...requestData
    };

    const belongsToReminder =
      data.reminderId === reminder.id ||
      storedIds.has(request.identifier);

    if (!belongsToReminder) continue;

    pendingIds.push(request.identifier);

    if (data.occurrenceKey) {
      existingKeys.add(data.occurrenceKey);
      continue;
    }

    // Match older notifications using their inbox scheduled date.
    const kind = data.notificationKind;
    const scheduledTime = inboxRow
      ? new Date(inboxRow.scheduledFor).getTime()
      : NaN;

    if (
      kind &&
      Number.isFinite(scheduledTime)
    ) {
      existingKeys.add(
        getOccurrenceKey(reminder.id, kind, new Date(scheduledTime))
      );
    }
  }

  const newIds: string[] = [];

  try {
    for (const item of getReminderDates(reminder)) {
      const key = getOccurrenceKey(reminder.id, item.kind, item.date);

      if (existingKeys.has(key)) continue;

      const notificationId = await createReminderNotification(reminder, item);
      newIds.push(notificationId);
      existingKeys.add(key);
    }

    await billReminderRepository.updateScheduleId(
      reminder.id,
      [...new Set([...pendingIds, ...newIds])]
    );
  } catch (error) {
    if (newIds.length) {
      await cancelNotifications(newIds);
      await notificationInboxRepository.cancelByNotificationIds(newIds);
    }

    await billReminderRepository.updateScheduleId(reminder.id, pendingIds);
    throw error;
  }
}

export async function refreshBillReminderSchedules(): Promise<void> {
  const reminders = await billReminderRepository.getAll();

  for (const reminder of reminders) {
    await runWithReminderLock(reminder.id, async () => {
      const current = await billReminderRepository.getById(reminder.id);

      if (!current || !current.isEnabled) return;

      await refreshReminderInternal(current);
    });
  }
}

async function cancelBillReminderInternal(reminder: BillReminder): Promise<void> {
  const current = await billReminderRepository.getById(reminder.id);
  const ids = getExistingIds(
    current?.scheduledNotificationId ?? reminder.scheduledNotificationId
  );

  if (ids.length) {
    await cancelNotifications(ids);
    await notificationInboxRepository.cancelByNotificationIds(ids);
  }

  await billReminderRepository.updateScheduleId(reminder.id, []);
}

export async function cancelBillReminder(reminder: BillReminder): Promise<void> {
  await runWithReminderLock(reminder.id, () =>
    cancelBillReminderInternal(reminder)
  );
}


export async function rebuildBillReminderSchedules(
  shouldSchedule: boolean
): Promise<void> {
  const [reminders, scheduled] = await Promise.all([
    billReminderRepository.getAll(),
    getScheduledNotifications()
  ]);

  const reminderIds = new Set(reminders.map((reminder) => reminder.id));

  const oldIds = scheduled
    .filter((request) => {
      const data = parseNotificationData(request.content.data);

      return data.type === "bill" ||
        (data.reminderId !== undefined && reminderIds.has(data.reminderId));
    })
    .map((request) => request.identifier);

  if (oldIds.length) {
    await cancelNotifications(oldIds);
    await notificationInboxRepository.cancelByNotificationIds(oldIds);
  }

  const db = await getDatabase();

  await db.runAsync(
    `UPDATE notification_inbox
     SET status = 'cancelled'
     WHERE type = 'bill' AND status = 'scheduled'`
  );

  for (const reminder of reminders) {
    await runWithReminderLock(reminder.id, async () => {
      const current = await billReminderRepository.getById(reminder.id);

      if (!current) return;

      if (shouldSchedule && current.isEnabled) {
        await scheduleBillReminderInternal(current);
      } else {
        await cancelBillReminderInternal(current);
      }
    });
  }
}
