// Heal Talk schedules everything in Turkey time. Turkey has used UTC+3 all year since 2016,
// so a fixed offset is exact and avoids time-zone library dependencies.
export const TZ = "Europe/Istanbul";
export const TZ_OFFSET_MINUTES = 180;
const MINUTE = 60_000;

/** Calendar date ("YYYY-MM-DD"), weekday (0 = Sunday) and minute of day of an instant, in Turkey time. */
export function localParts(date: Date): { dateKey: string; weekday: number; minuteOfDay: number } {
  const shifted = new Date(date.getTime() + TZ_OFFSET_MINUTES * MINUTE);
  return {
    dateKey: shifted.toISOString().slice(0, 10),
    weekday: shifted.getUTCDay(),
    minuteOfDay: shifted.getUTCHours() * 60 + shifted.getUTCMinutes(),
  };
}

/** The UTC instant of a Turkey-time calendar date plus minutes after midnight. */
export function localToUtc(dateKey: string, minuteOfDay: number): Date {
  const [y, m, d] = dateKey.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d, 0, minuteOfDay) - TZ_OFFSET_MINUTES * MINUTE);
}

/** Adds whole days to a "YYYY-MM-DD" key. */
export function addDays(dateKey: string, days: number): string {
  const [y, m, d] = dateKey.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
}

export function minutesToLabel(minute: number): string {
  return `${String(Math.floor(minute / 60)).padStart(2, "0")}:${String(minute % 60).padStart(2, "0")}`;
}

export function formatDateTime(date: Date): string {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: TZ, weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit",
  }).format(date);
}

export function formatDay(date: Date): string {
  return new Intl.DateTimeFormat("en-GB", { timeZone: TZ, weekday: "long", day: "numeric", month: "long" }).format(date);
}

export function formatTime(date: Date): string {
  return new Intl.DateTimeFormat("en-GB", { timeZone: TZ, hour: "2-digit", minute: "2-digit" }).format(date);
}

export const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
