import assert from "node:assert/strict";
import { test } from "node:test";
import { escapeHtml, isDeliverable, sendEmail } from "./mailer.ts";

test("demo and reserved addresses are never emailed", () => {
  assert.equal(isDeliverable("ayse@gmail.com"), true);
  assert.equal(isDeliverable("demo.patient@healtalk.example"), false);
  assert.equal(isDeliverable("someone@example.com"), false);
  assert.equal(isDeliverable("x@site.test"), false);
  assert.equal(isDeliverable("elif.demo@healtalk.app"), false);
  assert.equal(isDeliverable("no-at-sign"), false);
});

test("names in emails can't inject HTML", () => {
  assert.equal(escapeHtml(`<script>"x" & 'y'</script>`), "&lt;script&gt;&quot;x&quot; &amp; &#39;y&#39;&lt;/script&gt;");
});

test("without an email key nothing is sent", async () => {
  delete process.env.RESEND_API_KEY;
  assert.equal(await sendEmail("ayse@gmail.com", "Hi", "Body"), false);
});
