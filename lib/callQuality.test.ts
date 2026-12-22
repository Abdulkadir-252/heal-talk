import assert from "node:assert/strict";
import { test } from "node:test";
import { rateConnection } from "./callQuality.ts";

test("rates a call from its delay and lost packets", () => {
  assert.equal(rateConnection(0.05, 0), "good");
  assert.equal(rateConnection(undefined, 0), "good");
  assert.equal(rateConnection(0.25, 0), "fair");
  assert.equal(rateConnection(0.05, 0.03), "fair");
  assert.equal(rateConnection(0.5, 0), "poor");
  assert.equal(rateConnection(0.05, 0.1), "poor");
});
