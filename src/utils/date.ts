import {
  format,
  isToday,
  isYesterday,
  parseISO
} from "date-fns";

export function formatDate(date: string | Date, pattern = "dd MMM yyyy"): string {
  const parsedDate = typeof date === "string" ? parseISO(date) : date;

  if (Number.isNaN(parsedDate.getTime())) {
    return "Invalid date";
  }

  return format(parsedDate, pattern);
}

export function formatRelativeDate(date: string | Date): string {
  const parsedDate = typeof date === "string" ? parseISO(date) : date;

  if (Number.isNaN(parsedDate.getTime())) {
    return "Invalid date";
  }

  if (isToday(parsedDate)) return "Today";
  if (isYesterday(parsedDate)) return "Yesterday";

  return format(parsedDate, "dd MMM");
}

export function getCurrentMonthRange() {
  const now = new Date();

  return {
    start: new Date(now.getFullYear(), now.getMonth(), 1).toISOString(),
    end: new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59).toISOString()
  };
}