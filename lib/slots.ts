import { addDays, localParts, localToUtc } from "./time.ts";

export const SESSION_MINUTES = 50; // a classic "therapy hour"
export const SLOT_STEP_MINUTES = 60; // sessions start on the hour inside an opening
export const MIN_NOTICE_MINUTES = 60; // book at least one hour ahead
export const BOOKING_WINDOW_DAYS = 28; // and at most four weeks ahead
const MINUTE = 60_000;

export type Rule = { weekday: number; startMinute: number; endMinute: number };
export type Busy = { startsAt: Date; endsAt: Date };

export function overlaps(aStart: Date, aEnd: Date, bStart: Date, bEnd: Date): boolean {
  return aStart < bEnd && bStart < aEnd;
}

/** Free session start times for the next `days` days (Turkey time), earliest first. */
export function computeSlots(rules: Rule[], busy: Busy[], now: Date, days = 14): Date[] {
  const earliest = new Date(now.getTime() + MIN_NOTICE_MINUTES * MINUTE);
  const today = localParts(now).dateKey;
  const result: Date[] = [];
  for (let i = 0; i < Math.min(days, BOOKING_WINDOW_DAYS); i++) {
    const dateKey = addDays(today, i);
    const weekday = localParts(localToUtc(dateKey, 12 * 60)).weekday;
    for (const rule of rules) {
      if (rule.weekday !== weekday) continue;
      for (let m = rule.startMinute; m + SESSION_MINUTES <= rule.endMinute; m += SLOT_STEP_MINUTES) {
        const start = localToUtc(dateKey, m);
        const end = new Date(start.getTime() + SESSION_MINUTES * MINUTE);
        if (start < earliest) continue;
        if (busy.some((b) => overlaps(start, end, b.startsAt, b.endsAt))) continue;
        result.push(start);
      }
    }
  }
  const unique = [...new Map(result.map((d) => [d.getTime(), d])).values()];
  return unique.sort((a, b) => a.getTime() - b.getTime());
}

/** Why `start` can't be booked, or null if it can. */
export function bookingProblem(rules: Rule[], busy: Busy[], start: Date, now: Date): string | null {
  if (start.getTime() < now.getTime() + MIN_NOTICE_MINUTES * MINUTE) return "Sessions must be booked at least 1 hour in advance.";
  if (start.getTime() > now.getTime() + BOOKING_WINDOW_DAYS * 24 * 60 * MINUTE) return "Sessions can be booked up to 4 weeks ahead.";
  const { weekday, minuteOfDay } = localParts(start);
  const fits = rules.some(
    (r) => r.weekday === weekday && minuteOfDay >= r.startMinute && minuteOfDay + SESSION_MINUTES <= r.endMinute &&
      (minuteOfDay - r.startMinute) % SLOT_STEP_MINUTES === 0,
  );
  if (!fits) return "That time is not in the psychologist's opening hours.";
  const end = new Date(start.getTime() + SESSION_MINUTES * MINUTE);
  if (busy.some((b) => overlaps(start, end, b.startsAt, b.endsAt))) return "That time has just been booked. Please pick another.";
  return null;
}

/** Checks a psychologist's weekly openings; returns the first problem found, or null. */
export function rulesProblem(rules: Rule[]): string | null {
  for (const r of rules) {
    if (!Number.isInteger(r.weekday) || r.weekday < 0 || r.weekday > 6) return "Pick a day of the week.";
    if (r.startMinute < 0 || r.endMinute > 24 * 60 || r.startMinute >= r.endMinute) return "Each opening must end after it starts.";
    if (r.endMinute - r.startMinute < SESSION_MINUTES) return `Each opening must be at least ${SESSION_MINUTES} minutes long.`;
  }
  for (let i = 0; i < rules.length; i++) {
    for (let j = i + 1; j < rules.length; j++) {
      const a = rules[i], b = rules[j];
      if (a.weekday === b.weekday && a.startMinute < b.endMinute && b.startMinute < a.endMinute) return "Two openings on the same day overlap.";
    }
  }
  return null;
}
