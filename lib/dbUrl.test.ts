import { test } from "node:test";
import assert from "node:assert/strict";
import { directDatabaseUrl, describeValue } from "./dbUrl.ts";

const pooled = "postgresql://u:p@ep-cool-1-pooler.eu-central-1.aws.neon.tech/neondb?sslmode=require&channel_binding=require";
const direct = "postgresql://u:p@ep-cool-1.eu-central-1.aws.neon.tech/neondb?sslmode=require";

test("switches a Neon pooled URL to the direct host and keeps SSL", () => {
  assert.equal(directDatabaseUrl(pooled), direct);
});

test("leaves other URLs as they are", () => {
  const raw = "postgresql://healtalk:healtalk@localhost:5432/healtalk";
  assert.equal(directDatabaseUrl(raw), raw);
});

test("accepts the link wrapped the way snippets copy it", () => {
  assert.equal(directDatabaseUrl(` DATABASE_URL='${pooled}'\n`), direct);
  assert.equal(directDatabaseUrl(`psql '${pooled}'`), direct);
  assert.equal(directDatabaseUrl(`"${pooled}"`), direct);
});

test("explains what to paste when there is no link, without printing the value", () => {
  assert.throws(() => directDatabaseUrl("psql -h pg.neon.tech"), /starts with postgresql:\/\//);
  assert.doesNotMatch(describeValue("secret-password-value"), /password-value/);
});
