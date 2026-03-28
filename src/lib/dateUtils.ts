import {
  addDays,
  eachDayOfInterval,
  format,
  isAfter,
  isBefore,
  isSameDay,
  parseISO,
  startOfToday,
  startOfWeek,
  subDays,
  subMonths,
  subWeeks,
  subYears
} from "date-fns";

import type { AppPeriod } from "../types";

export function toDateKey(date: Date) {
  return format(date, "yyyy-MM-dd");
}

export function fromDateKey(dateKey: string) {
  return parseISO(`${dateKey}T00:00:00`);
}

export function getTodayKey() {
  return toDateKey(startOfToday());
}

export function getYesterdayKey() {
  return toDateKey(subDays(startOfToday(), 1));
}

export function getWeekStart(dateKey: string, weekStartsOn: 0 | 1) {
  return toDateKey(startOfWeek(fromDateKey(dateKey), { weekStartsOn }));
}

export function getWeekDates(dateKey: string, weekStartsOn: 0 | 1) {
  const start = startOfWeek(fromDateKey(dateKey), { weekStartsOn });

  return eachDayOfInterval({
    start,
    end: addDays(start, 6)
  }).map(toDateKey);
}

export function isDateLocked(dateKey: string, strictMode: boolean) {
  if (!strictMode) {
    return false;
  }

  const threshold = fromDateKey(getYesterdayKey());
  return isBefore(fromDateKey(dateKey), threshold);
}

export function isToday(dateKey: string) {
  return isSameDay(fromDateKey(dateKey), startOfToday());
}

export function getGreeting(now = new Date()) {
  const hour = now.getHours();

  if (hour < 12) {
    return "Good morning";
  }

  if (hour < 18) {
    return "Good afternoon";
  }

  return "Good evening";
}

export function formatHeaderDate(dateKey: string) {
  return format(fromDateKey(dateKey), "EEEE, MMM d");
}

export function formatCalendarLabel(dateKey: string) {
  return format(fromDateKey(dateKey), "EEE");
}

export function formatDayNumber(dateKey: string) {
  return format(fromDateKey(dateKey), "d");
}

export function formatShortDate(dateKey: string) {
  return format(fromDateKey(dateKey), "MMM d");
}

export function formatFullDate(dateKey: string) {
  return format(fromDateKey(dateKey), "MMM d, yyyy");
}

export function formatTimeOfDay(time: string) {
  const [hours, minutes] = time.split(":").map(Number);
  const date = new Date();
  date.setHours(hours, minutes, 0, 0);
  return format(date, "h:mm a");
}

export function formatDuration(totalMinutes: number) {
  const safeMinutes = Math.max(0, totalMinutes);
  const hours = Math.floor(safeMinutes / 60);
  const minutes = safeMinutes % 60;

  if (hours === 0) {
    return `${minutes}m`;
  }

  if (minutes === 0) {
    return `${hours}h`;
  }

  return `${hours}h ${minutes}m`;
}

export function compareDateKeys(left: string, right: string) {
  if (left === right) {
    return 0;
  }

  return isAfter(fromDateKey(left), fromDateKey(right)) ? 1 : -1;
}

export function rangeStartForPeriod(period: AppPeriod, todayKey = getTodayKey()) {
  const baseDate = fromDateKey(todayKey);

  switch (period) {
    case "week":
      return toDateKey(subWeeks(baseDate, 1));
    case "month":
      return toDateKey(subMonths(baseDate, 1));
    case "quarter":
      return toDateKey(subMonths(baseDate, 3));
    case "year":
      return toDateKey(subYears(baseDate, 1));
    default:
      return todayKey;
  }
}

