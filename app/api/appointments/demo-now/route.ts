import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth.ts";
import { prisma } from "@/lib/db.ts";
import { DEMO_ACCOUNTS } from "@/lib/demo.ts";
import { emitTo } from "@/lib/emit.ts";
import { HttpError, route } from "@/lib/http.ts";
import { SESSION_MINUTES } from "@/lib/slots.ts";

// Demo only: starts a session right now between the demo patient and the demo psychologist,
// so visitors can try the video room without waiting for a booked time.
export const POST = route(async () => {
  const me = await requireUser();
  if (!me.isDemo || (me.email !== DEMO_ACCOUNTS.patient && me.email !== DEMO_ACCOUNTS.psychologist)) {
    throw new HttpError(403, "Only the demo patient and demo psychologist can start an instant session.");
  }
  const [patient, psych] = await Promise.all([
    prisma.user.findUniqueOrThrow({ where: { email: DEMO_ACCOUNTS.patient } }),
    prisma.user.findUniqueOrThrow({ where: { email: DEMO_ACCOUNTS.psychologist } }),
  ]);
  const now = new Date();
  const existing = await prisma.appointment.findFirst({
    where: { patientId: patient.id, psychologistId: psych.id, status: "BOOKED", startsAt: { lte: now }, endsAt: { gte: now } },
  });
  const appt = existing ?? await prisma.appointment.create({
    data: { patientId: patient.id, psychologistId: psych.id, startsAt: now, endsAt: new Date(now.getTime() + SESSION_MINUTES * 60_000), reason: "Instant demo session" },
  });
  emitTo(`user:${psych.id}`, "appointments:changed", { id: appt.id });
  emitTo(`user:${patient.id}`, "appointments:changed", { id: appt.id });
  return NextResponse.json({ id: appt.id });
});
