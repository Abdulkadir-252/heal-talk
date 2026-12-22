import assert from "node:assert/strict";
import { test } from "node:test";
import { ACCESS_MESSAGES, demoMismatch, ownerAdminEmail, signInProblem } from "./access.ts";

const ADMIN = "owner@example.com";
const base = { status: "ACTIVE" as const, email: "someone@example.com" };

test("the owner's admin email is read from the environment and normalised", () => {
  assert.equal(ownerAdminEmail({ ADMIN_EMAIL: "  Owner@Example.com " }), "owner@example.com");
  assert.equal(ownerAdminEmail({}), null);
  assert.equal(ownerAdminEmail({ ADMIN_EMAIL: "  " }), null);
});

test("only the owner's email can use the admin role", () => {
  assert.equal(signInProblem({ ...base, role: "ADMIN", email: "OWNER@example.com" }, ADMIN), null);
  assert.equal(signInProblem({ ...base, role: "ADMIN", email: "intruder@example.com" }, ADMIN), ACCESS_MESSAGES.notAdmin);
  assert.equal(signInProblem({ ...base, role: "ADMIN", email: ADMIN }, null), ACCESS_MESSAGES.notAdmin, "no admin at all when ADMIN_EMAIL is unset");
});

test("psychologists sign in only once approved", () => {
  assert.equal(signInProblem({ ...base, role: "PSYCHOLOGIST", psychologist: { verification: "APPROVED" } }, ADMIN), null);
  assert.equal(signInProblem({ ...base, role: "PSYCHOLOGIST", psychologist: { verification: "PENDING" } }, ADMIN), ACCESS_MESSAGES.pending);
  assert.equal(signInProblem({ ...base, role: "PSYCHOLOGIST", psychologist: { verification: "REJECTED" } }, ADMIN), ACCESS_MESSAGES.rejected);
  assert.equal(signInProblem({ ...base, role: "PSYCHOLOGIST", psychologist: null }, ADMIN), ACCESS_MESSAGES.pending);
});

test("patients sign in freely unless suspended", () => {
  assert.equal(signInProblem({ ...base, role: "PATIENT" }, ADMIN), null);
  assert.equal(signInProblem({ ...base, role: "PATIENT", status: "SUSPENDED" }, ADMIN), ACCESS_MESSAGES.suspended);
  assert.equal(signInProblem({ ...base, role: "ADMIN", email: ADMIN, status: "SUSPENDED" }, ADMIN), ACCESS_MESSAGES.suspended);
});

test("demo and real accounts are kept apart", () => {
  assert.equal(demoMismatch(false, false), null);
  assert.equal(demoMismatch(true, true), null);
  assert.match(demoMismatch(false, true)!, /example profile/);
  assert.match(demoMismatch(true, false)!, /Demo accounts/);
});
