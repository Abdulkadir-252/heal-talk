// Checks the live features against a running server with demo data:
// socket auth, chat delivery and typing, video-signal relay, room limits, and race-free booking.
// Usage: BASE_URL=http://localhost:3000 node scripts/realtime-check.ts
import { io, type Socket } from "socket.io-client";

const BASE = process.env.BASE_URL ?? "http://localhost:3000";
let passed = 0;
function ok(name: string, cond: unknown) {
  if (!cond) { console.error(`FAIL ${name}`); process.exit(1); }
  console.log(`ok   ${name}`); passed++;
}
async function post(path: string, body: unknown, cookie = "") {
  const res = await fetch(BASE + path, { method: "POST", headers: { "content-type": "application/json", cookie }, body: JSON.stringify(body) });
  const setCookie = res.headers.get("set-cookie")?.split(";")[0] ?? cookie;
  return { status: res.status, json: await res.json().catch(() => ({})), cookie: setCookie };
}
const connect = (cookie: string) => io(BASE, { path: "/socket.io", transports: ["websocket"], extraHeaders: { cookie }, reconnection: false });
const once = <T,>(s: Socket, ev: string, ms = 5000) => new Promise<T>((res, rej) => { const t = setTimeout(() => rej(new Error(`timeout waiting for ${ev}`)), ms); s.once(ev, (d: T) => { clearTimeout(t); res(d); }); });
const emitAck = <T,>(s: Socket, ev: string, arg: unknown) => new Promise<T>((res) => s.emit(ev, arg, res));

// 1. Sockets without a valid session are refused.
const anon = connect("");
const refused = await new Promise<string>((res) => { anon.on("connect_error", (e) => res(e.message)); anon.on("connect", () => res("connected")); });
ok("socket without a session is refused", refused === "unauthorized");
anon.close();

// 2. Demo patient and demo psychologist connect.
const patient = await post("/api/auth/demo", { role: "patient" });
const psych = await post("/api/auth/demo", { role: "psychologist" });
const sp = connect(patient.cookie), sy = connect(psych.cookie);
await Promise.all([once(sp, "connect"), once(sy, "connect")]);
ok("both demo users connect", sp.connected && sy.connected);

// 3. Chat: message and typing reach the other side live.
const conv = await post("/api/conversations", { withUserId: psych.json.id }, patient.cookie);
ok("conversation opened", conv.status === 200);
const j1 = await emitAck<{ ok: boolean }>(sp, "conversation:join", conv.json.id);
const j2 = await emitAck<{ ok: boolean }>(sy, "conversation:join", conv.json.id);
ok("both join the conversation room", j1.ok && j2.ok);
const typing = once<{ userId: string }>(sy, "conversation:typing");
sp.emit("conversation:typing", conv.json.id);
ok("typing indicator delivered", (await typing).userId === patient.json.id);
const incoming = once<{ body: string }>(sy, "message:new");
await post(`/api/conversations/${conv.json.id}/messages`, { body: "Live hello from the test" }, patient.cookie);
ok("message delivered live", (await incoming).body === "Live hello from the test");

// 4. Strangers can't join someone else's conversation.
const stranger = await post("/api/auth/register", { name: "Eve", email: `eve-${Date.now()}@example.com`, password: "long-enough-pw", role: "PATIENT" });
const se = connect(stranger.cookie);
await once(se, "connect");
ok("stranger can't join the conversation", !(await emitAck<{ ok: boolean }>(se, "conversation:join", conv.json.id)).ok);

// 5. Video: start an instant demo session, both join, signals are relayed, a third person is refused.
const appt = await post("/api/appointments/demo-now", {}, patient.cookie);
ok("instant demo session created", appt.status === 200);
const first = await emitAck<{ ok: boolean; initiator?: boolean }>(sy, "session:join", appt.json.id);
const peerJoined = once(sy, "session:peer-joined");
const second = await emitAck<{ ok: boolean; initiator?: boolean }>(sp, "session:join", appt.json.id);
ok("first to arrive waits, second starts the call", first.ok && !first.initiator && second.ok && second.initiator);
await peerJoined;
ok("first person is told the other arrived", true);
const signal = once<{ type: string; sdp: string }>(sy, "session:signal");
sp.emit("session:signal", { appointmentId: appt.json.id, data: { type: "offer", sdp: "v=0 test" } });
ok("WebRTC offer relayed to the other side", (await signal).sdp === "v=0 test");
ok("a stranger can't enter the video room", !(await emitAck<{ ok: boolean }>(se, "session:join", appt.json.id)).ok);
const left = once(sy, "session:peer-left");
sp.emit("session:leave");
await left;
ok("leaving tells the other person", true);

// 6. Ten people try to book the same slot at the same moment: exactly one gets it.
// Real patients can't book example profiles, so a real psychologist applies and the admin approves them.
async function send(method: string, path: string, body: unknown, cookie: string) {
  return (await fetch(BASE + path, { method, headers: { "content-type": "application/json", cookie }, body: JSON.stringify(body) })).status;
}
const stamp = Date.now();
const applicant = await post("/api/auth/register", { name: "Race Psychologist", email: `race-psych-${stamp}@example.com`, password: "long-enough-pw", role: "PSYCHOLOGIST", title: "Psychologist", licenseNumber: `RACE-${stamp}` });
const admin = await post("/api/auth/login", { email: process.env.ADMIN_EMAIL ?? "owner@example.com", password: process.env.ADMIN_PASSWORD ?? "ci-only-admin-password" });
ok("admin signs in to approve a psychologist", admin.status === 200);
ok("approval", (await send("PATCH", `/api/admin/psychologists/${applicant.json.id}`, { decision: "APPROVED" }, admin.cookie)) === 200);
const racePsych = await post("/api/auth/login", { email: `race-psych-${stamp}@example.com`, password: "long-enough-pw" });
ok("hours set", (await send("PUT", "/api/me/availability", { rules: [0, 1, 2, 3, 4, 5, 6].map((weekday) => ({ weekday, startMinute: 480, endMinute: 1320 })) }, racePsych.cookie)) === 200);
const slots = await (await fetch(`${BASE}/api/psychologists/${applicant.json.id}/slots`)).json();
const slot = slots.slots.at(-1);
const racers = await Promise.all(Array.from({ length: 10 }, (_, i) =>
  post("/api/auth/register", { name: `Racer ${i}`, email: `racer-${i}-${Date.now()}@example.com`, password: "long-enough-pw", role: "PATIENT" })));
const results = await Promise.all(racers.map((r) => post("/api/appointments", { psychologistId: applicant.json.id, startsAt: slot }, r.cookie)));
const wins = results.filter((r) => r.status === 201).length;
ok(`simultaneous bookings: 1 succeeded, ${results.length - wins} told the slot was taken`, wins === 1 && results.every((r) => r.status === 201 || r.status === 409));

for (const s of [sp, sy, se]) s.close();
console.log(`All ${passed} real-time checks passed.`);
process.exit(0);
