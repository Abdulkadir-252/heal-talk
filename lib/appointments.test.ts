import { test } from "node:test";
import assert from "node:assert/strict";
import { canCancel, canComplete, canJoinSession } from "./appointments.ts";

const start = new Date("2027-01-04T07:00:00Z");
const appt = { status: "BOOKED" as const, startsAt: start, endsAt: new Date(start.getTime() + 50 * 60_000), patientId: "pat", psychologistId: "psy" };
const at = (minutesFromStart: number) => new Date(start.getTime() + minutesFromStart * 60_000);

test("the video room opens 15 minutes early and closes 10 minutes after the end", () => {
  assert.equal(canJoinSession(appt, "pat", at(-16)).ok, false);
  assert.equal(canJoinSession(appt, "pat", at(-15)).ok, true);
  assert.equal(canJoinSession(appt, "psy", at(59)).ok, true);
  assert.equal(canJoinSession(appt, "psy", at(61)).ok, false);
});

test("only the two participants can join, and only booked sessions", () => {
  assert.equal(canJoinSession(appt, "stranger", at(0)).ok, false);
  assert.equal(canJoinSession({ ...appt, status: "CANCELLED" }, "pat", at(0)).ok, false);
});

test("either participant can cancel before the start, nobody after", () => {
  assert.equal(canCancel(appt, "pat", at(-5 * 60)), null);
  assert.match(canCancel(appt, "pat", at(-5 * 60 + 1))!, /5 hours/);
  assert.match(canCancel(appt, "pat", at(-60))!, /5 hours/);
  assert.equal(canCancel(appt, "psy", at(-60)), null);
  assert.equal(canCancel(appt, "psy", at(-1)), null);
  assert.match(canCancel(appt, "pat", at(1))!, /started/);
  assert.match(canCancel(appt, "stranger", at(-60))!, /someone else/);
});

test("only the psychologist completes, and only after the start", () => {
  assert.equal(canComplete(appt, "psy", at(30)), null);
  assert.match(canComplete(appt, "pat", at(30))!, /Only the psychologist/);
  assert.match(canComplete(appt, "psy", at(-5))!, /started/);
});
