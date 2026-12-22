import { test } from "node:test";
import assert from "node:assert/strict";
import { bookingProblem, computeSlots, rulesProblem } from "./slots.ts";
import { localParts, localToUtc } from "./time.ts";

// Monday 2027-01-04, 08:00 Turkey time.
const now = localToUtc("2027-01-04", 8 * 60);
const mondayMorning = { weekday: 1, startMinute: 9 * 60, endMinute: 12 * 60 };

test("time helpers convert between Turkey time and UTC", () => {
  assert.equal(now.toISOString(), "2027-01-04T05:00:00.000Z");
  assert.deepEqual(localParts(now), { dateKey: "2027-01-04", weekday: 1, minuteOfDay: 480 });
  // 23:30 Turkey time is still the same local day, though UTC says 20:30.
  assert.equal(localParts(new Date("2027-01-04T20:30:00Z")).dateKey, "2027-01-04");
});

test("an opening of 09:00-12:00 gives three 50-minute sessions on the hour", () => {
  const slots = computeSlots([mondayMorning], [], now, 1);
  assert.deepEqual(slots.map((s) => localParts(s).minuteOfDay), [540, 600, 660]);
});

test("slots repeat weekly and skip other weekdays", () => {
  const slots = computeSlots([mondayMorning], [], now, 14);
  assert.equal(slots.length, 6);
  assert.ok(slots.every((s) => localParts(s).weekday === 1));
});

test("booked sessions and short notice are removed", () => {
  const busy = [{ startsAt: localToUtc("2027-01-04", 600), endsAt: localToUtc("2027-01-04", 650) }];
  const at0830 = localToUtc("2027-01-04", 8 * 60 + 30); // 09:00 is now only 30 minutes away
  const slots = computeSlots([mondayMorning], busy, at0830, 1);
  assert.deepEqual(slots.map((s) => localParts(s).minuteOfDay), [660]);
});

test("bookingProblem accepts a free aligned slot and explains every refusal", () => {
  assert.equal(bookingProblem([mondayMorning], [], localToUtc("2027-01-04", 600), now), null);
  assert.match(bookingProblem([mondayMorning], [], localToUtc("2027-01-04", 630), now)!, /opening hours/);
  assert.match(bookingProblem([mondayMorning], [], localToUtc("2027-01-04", 11 * 60 + 30), now)!, /opening hours/);
  assert.match(bookingProblem([mondayMorning], [], localToUtc("2027-01-04", 8 * 60 + 30), now)!, /1 hour/);
  assert.match(bookingProblem([mondayMorning], [], localToUtc("2027-03-01", 600), now)!, /4 weeks/);
  const busy = [{ startsAt: localToUtc("2027-01-04", 600), endsAt: localToUtc("2027-01-04", 650) }];
  assert.match(bookingProblem([mondayMorning], busy, localToUtc("2027-01-04", 600), now)!, /just been booked/);
});

test("rulesProblem catches bad and overlapping openings", () => {
  assert.equal(rulesProblem([mondayMorning, { weekday: 1, startMinute: 780, endMinute: 900 }]), null);
  assert.match(rulesProblem([{ weekday: 1, startMinute: 600, endMinute: 540 }])!, /end after/);
  assert.match(rulesProblem([{ weekday: 1, startMinute: 600, endMinute: 630 }])!, /50 minutes/);
  assert.match(rulesProblem([mondayMorning, { weekday: 1, startMinute: 660, endMinute: 780 }])!, /overlap/);
  assert.match(rulesProblem([{ weekday: 7, startMinute: 0, endMinute: 60 }])!, /day of the week/);
});
