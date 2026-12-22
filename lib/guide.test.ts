import assert from "node:assert/strict";
import { test } from "node:test";
import { GUIDE_WELCOME, GUIDE_WELCOME_TR, type GuidePsych, guideReply, guideSystem, isTurkish, recommend } from "./guide.ts";

test("greets visitors", () => {
  assert.equal(guideReply("Hello!"), GUIDE_WELCOME);
  assert.equal(guideReply("merhaba"), GUIDE_WELCOME_TR);
});

test("answers the common questions from the site's facts", () => {
  assert.match(guideReply("How do I book a session?"), /Find a psychologist/);
  assert.match(guideReply("Can I cancel my appointment?"), /5 hours/);
  assert.match(guideReply("how does the video call work"), /15 minutes before/);
  assert.match(guideReply("Is my data private?"), /only to you and your psychologist/);
  assert.match(guideReply("Randevumu iptal edebilir miyim?"), /5 saat kalana kadar/);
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

const DIR: GuidePsych[] = [
  { id: "p1", name: "Dr. Elif Arslan", title: "Clinical Psychologist", specialties: ["Anxiety", "Panic attacks", "Stress"], languages: ["Turkish", "English"], price: 1400, years: 9, isDemo: true, nextFree: new Date("2027-01-04T09:00:00Z") },
  { id: "p2", name: "Amina Yusuf", title: "Trauma-Informed Therapist", specialties: ["Trauma", "Grief"], languages: ["English", "Somali", "Arabic"], price: 1500, years: 8, isDemo: false, nextFree: null },
  { id: "p3", name: "Mert Kaya", title: "Counselling Psychologist", specialties: ["Depression", "Self-esteem"], languages: ["Turkish"], price: 1100, years: 6, isDemo: false, nextFree: new Date("2027-01-05T10:00:00Z") },
];

test("recommends psychologists that match the need, in English and Turkish", () => {
  assert.deepEqual(recommend("I have a lot of anxiety", DIR).map((p) => p.id), ["p1"]);
  assert.deepEqual(recommend("Kaygı ve panik atak yaşıyorum", DIR).map((p) => p.id), ["p1"]);
  assert.deepEqual(recommend("someone who speaks Somali", DIR).map((p) => p.id), ["p2"]);
  assert.deepEqual(recommend("I feel depressed and sad", DIR).map((p) => p.id), ["p3"]);
  assert.deepEqual(recommend("how do I book", DIR), []);
});

test("the offline guide names matching psychologists with a profile link and next time", () => {
  const r = guideReply("Help me find a psychologist for anxiety", DIR);
  assert.match(r, /Dr\. Elif Arslan/);
  assert.match(r, /\/psychologists\/p1/);
  assert.match(r, /example profile/);
  assert.match(r, /1400 TL/);
  assert.match(r, /Turkey time/);
  // A psychologist asking to join gets the joining facts, not recommendations.
  assert.match(guideReply("I'm a psychologist, can I join?", DIR), /licence/);
});

test("the AI prompt lists only the real directory", () => {
  const s = guideSystem("a visitor", DIR);
  assert.match(s, /Amina Yusuf/);
  assert.match(s, /\/psychologists\/p3/);
  assert.match(s, /never invent/);
  assert.match(guideSystem("a visitor", []), /No psychologists are listed/);
});

test("understands Turkish word forms and keeps anxiety apart from work stress", () => {
  const kids: GuidePsych = { ...DIR[0], id: "k1", specialties: ["Children", "Parenting"], isDemo: false };
  const can: GuidePsych = { ...DIR[0], id: "c1", specialties: ["Sleep", "Work stress"], isDemo: false };
  assert.deepEqual(recommend("Çocuğum için psikolog arıyorum", [...DIR, kids]).map((p) => p.id), ["k1"]);
  assert.deepEqual(recommend("I have anxiety", [...DIR, can]).map((p) => p.id), ["p1"]);
  assert.deepEqual(recommend("work stress is too much", [...DIR, can]).map((p) => p.id), ["c1", "p1"]); // real profiles before example ones
});

test("answers Turkish questions in Turkish and English ones in English", () => {
  assert.ok(isTurkish("Nasıl randevu alırım?"));
  assert.ok(isTurkish("randevu nasil alinir"));
  assert.ok(!isTurkish("How do I book a session?"));
  assert.ok(!isTurkish("Is it private?"));
  assert.equal(guideReply("Merhaba"), GUIDE_WELCOME_TR);
  assert.equal(guideReply("Hello"), GUIDE_WELCOME);
  assert.match(guideReply("Nasıl randevu alırım?"), /Randevu almak için “Find a psychologist”/);
  assert.match(guideReply("How do I book a session?"), /^To book:/);
  assert.match(guideReply("Randevumu iptal edebilir miyim?"), /iptal edebilirsiniz/);
  assert.match(guideReply("Teşekkürler"), /^Rica ederim/);
  assert.match(guideReply("asdf qwerty ğ"), /yardımcı olabilirim/);
  const tr = guideReply("Kaygı ve panik atak için psikolog arıyorum", DIR);
  assert.match(tr, /^Size uygun olabilecek psikologlar/);
  assert.match(tr, /seans başına \d+ TL/);
  assert.match(tr, /Profil: \/psychologists\/p1/);
});
