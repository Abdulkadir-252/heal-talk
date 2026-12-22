import assert from "node:assert/strict";
import { test } from "node:test";
import { GUIDE_WELCOME, guideReply, guideSystem } from "./guide.ts";

test("greets visitors", () => {
  assert.equal(guideReply("Hello!"), GUIDE_WELCOME);
  assert.equal(guideReply("merhaba"), GUIDE_WELCOME);
});

test("answers the common questions from the site's facts", () => {
  assert.match(guideReply("How do I book a session?"), /Find a psychologist/);
  assert.match(guideReply("Can I cancel my appointment?"), /5 hours/);
  assert.match(guideReply("how does the video call work"), /15 minutes before/);
  assert.match(guideReply("Is my data private?"), /only to you and your psychologist/);
  assert.match(guideReply("Randevumu iptal edebilir miyim?"), /5 hours/);
  assert.match(guideReply("I'm a psychologist, can I join?"), /licence/);
});

test("unknown questions get a helpful menu, not a guess", () => {
  assert.match(guideReply("what's the weather"), /I can help with booking/);
});

test("the AI prompt carries the rules and who is asking", () => {
  const s = guideSystem("a visitor who is not signed in");
  assert.match(s, /not a therapist/);
  assert.match(s, /112/);
  assert.match(s, /not signed in/);
});
