import { test } from "node:test";
import assert from "node:assert/strict";
import { directDatabaseUrl } from "./dbUrl.ts";

test("switches a Neon pooled URL to the direct host and keeps SSL", () => {
  const out = directDatabaseUrl("postgresql://u:p@ep-cool-1-pooler.eu-central-1.aws.neon.tech/neondb?sslmode=require&channel_binding=require");
  assert.equal(out, "postgresql://u:p@ep-cool-1.eu-central-1.aws.neon.tech/neondb?sslmode=require");
});

test("leaves other URLs as they are", () => {
  const raw = "postgresql://healtalk:healtalk@localhost:5432/healtalk";
  assert.equal(directDatabaseUrl(raw), raw);
});

test("explains what to paste when the value is not a connection string", () => {
  assert.throws(() => directDatabaseUrl("psql -h pg.neon.tech"), /starts with postgresql:\/\//);
});
