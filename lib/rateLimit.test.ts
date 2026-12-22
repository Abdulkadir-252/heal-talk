import { test } from "node:test";
import assert from "node:assert/strict";
import { createLimiter } from "./rateLimit.ts";

test("allows up to the limit per window, per key", () => {
  const check = createLimiter({ limit: 2, windowMs: 1000 });
  assert.equal(check("a", 0).ok, true);
  assert.equal(check("a", 10).ok, true);
  const third = check("a", 20);
  assert.equal(third.ok, false);
  assert.equal(third.retryAfterSec, 1);
  assert.equal(check("b", 20).ok, true);
  assert.equal(check("a", 1000).ok, true);
});
