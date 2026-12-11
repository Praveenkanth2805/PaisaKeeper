
import { describe, expect, it } from "vitest";
import type { BillReminder } from "./bill-reminder.types";
import { getReminderDates } from "./bill-reminder-schedule.utils";

function makeReminder(
  overrides: Partial<BillReminder> = {}
): BillReminder {
  return {
    id: "test-reminder",
    title: "Test bill",
    amount: 100,
    dueDate: "2026-01-05",
    reminderTime: "09:00",
    remindBeforeDays: 0,
    repeatFrequency: "once",
    selectedDates: [],
    selectedWeekdays: [],
    selectedMonthDays: [],
    isEnabled: true,
    scheduledNotificationId: null,
    lastNotifiedAt: null,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    deletedAt: null,
    version: 1,
    syncStatus: "synced",
    ...overrides
  };
}

const localDate = (year: number, month: number, day: number, hour = 9) =>
  new Date(year, month - 1, day, hour, 0, 0, 0);

describe("getReminderDates", () => {
  it("schedules a one-time reminder", () => {
    const result = getReminderDates(
      makeReminder(),
      localDate(2026, 1, 1, 8)
    );

    expect(result).toHaveLength(1);
    expect(result[0].date).toEqual(localDate(2026, 1, 5));
    expect(result[0].kind).toBe("due");
  });

  it("schedules multiple selected dates", () => {
    const result = getReminderDates(
      makeReminder({
        repeatFrequency: "multiple",
        selectedDates: ["2026-01-05", "2026-01-10"]
      }),
      localDate(2026, 1, 1, 8)
    );

    expect(result).toHaveLength(2);
    expect(result.map(item => item.date.getDate())).toEqual([5, 10]);
  });

  it("schedules daily reminders from today when the time is upcoming", () => {
    const result = getReminderDates(
      makeReminder({ repeatFrequency: "daily" }),
      localDate(2026, 1, 1, 8)
    );

    expect(result).toHaveLength(12);
    expect(result[0].date).toEqual(localDate(2026, 1, 1));
    expect(result[1].date).toEqual(localDate(2026, 1, 2));
  });

  it("starts daily reminders tomorrow when today's time has passed", () => {
    const result = getReminderDates(
      makeReminder({ repeatFrequency: "daily" }),
      localDate(2026, 1, 1, 10)
    );

    expect(result[0].date).toEqual(localDate(2026, 1, 2));
  });

  it("schedules reminders on selected weekdays", () => {
    const result = getReminderDates(
      makeReminder({
        repeatFrequency: "weekly",
        selectedWeekdays: [4]
      }),
      localDate(2026, 1, 1, 8)
    );

    expect(result.length).toBeGreaterThan(0);
    expect(result[0].date).toEqual(localDate(2026, 1, 1));
    expect(result.every(item => item.date.getDay() === 4)).toBe(true);
  });

  it("clamps monthly dates to the last day of shorter months", () => {
    const result = getReminderDates(
      makeReminder({
        repeatFrequency: "monthly",
        selectedMonthDays: [31]
      }),
      localDate(2026, 1, 1, 8)
    );

    const dueDates = result
      .filter(item => item.kind === "due")
      .slice(0, 3)
      .map(item => item.date);

    expect(dueDates).toEqual([
      localDate(2026, 1, 31),
      localDate(2026, 2, 28),
      localDate(2026, 3, 31)
    ]);
  });

  it("schedules yearly reminders and handles leap-day dates", () => {
    const result = getReminderDates(
      makeReminder({
        repeatFrequency: "yearly",
        dueDate: "2024-02-29"
      }),
      localDate(2026, 1, 1, 8)
    );

    const dueDates = result
      .filter(item => item.kind === "due")
      .map(item => item.date);

    expect(dueDates).toEqual([
      localDate(2026, 2, 28),
      localDate(2027, 2, 28),
      localDate(2028, 2, 29),
      localDate(2029, 2, 28),
      localDate(2030, 2, 28)
    ]);
  });

  it("schedules an advance reminder before the due date", () => {
    const result = getReminderDates(
      makeReminder({
        remindBeforeDays: 2
      }),
      localDate(2026, 1, 1, 8)
    );

    expect(result).toHaveLength(2);
    expect(result[0].date).toEqual(localDate(2026, 1, 3));
    expect(result[0].kind).toBe("advance");
    expect(result[1].date).toEqual(localDate(2026, 1, 5));
    expect(result[1].kind).toBe("due");
  });

  it("does not schedule a reminder whose time has already passed", () => {
    const result = getReminderDates(
      makeReminder(),
      localDate(2026, 1, 5, 9)
    );

    expect(result).toHaveLength(0);
  });

  it("ignores invalid calendar dates", () => {
    const result = getReminderDates(
      makeReminder({ dueDate: "2026-02-30" }),
      localDate(2026, 1, 1, 8)
    );

    expect(result).toHaveLength(0);
  });

  it("ignores invalid reminder times", () => {
    const result = getReminderDates(
      makeReminder({ reminderTime: "25:70" }),
      localDate(2026, 1, 1, 8)
    );

    expect(result).toHaveLength(0);
  });
});
