
import type { BillReminder } from "./bill-reminder.types";

export type ReminderNotification = {
  date: Date;
  kind: "due" | "advance";
};

export function getReminderDates(
  reminder: BillReminder,
  now: Date = new Date()
): ReminderNotification[] {
  const [hours, minutes] = reminder.reminderTime.split(":").map(Number);

  if (
    !Number.isInteger(hours) ||
    !Number.isInteger(minutes) ||
    hours < 0 || hours > 23 ||
    minutes < 0 || minutes > 59
  ) {
    return [];
  }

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

      for (
        let i = 0;
        i < 370 && dates.filter(item => item.kind === "due").length < 12;
        i++
      ) {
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
