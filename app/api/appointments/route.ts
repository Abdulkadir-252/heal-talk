import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth.ts";
import { bookAppointment } from "@/lib/booking.ts";
import { prisma } from "@/lib/db.ts";
import { emitTo } from "@/lib/emit.ts";
import { HttpError, parseBody, route } from "@/lib/http.ts";
import { bookingLimiter } from "@/lib/limits.ts";
import { bookingNotes, notify } from "@/lib/notify.ts";
import { bookSchema } from "@/lib/validation.ts";

export const POST = route(async (req: Request) => {
  const me = await requireUser("PATIENT");
  if (!bookingLimiter(me.id).ok) throw new HttpError(429, "You've booked a lot in the last hour. Please try again later.");
  const input = await parseBody(req, bookSchema);
  const appt = await bookAppointment(prisma, {
    patientId: me.id, psychologistId: input.psychologistId, startsAt: new Date(input.startsAt), reason: input.reason,
  });
  // Make sure the two can message each other from now on.
  await prisma.conversation.upsert({
    where: { patientId_psychologistId: { patientId: me.id, psychologistId: input.psychologistId } },
    create: { patientId: me.id, psychologistId: input.psychologistId },
    update: {},
  });
  emitTo(`user:${input.psychologistId}`, "appointments:changed", { id: appt.id });
  // Tell the psychologist (in the app, live, and by email when it's set up), and confirm to the patient.
  const psych = await prisma.user.findUnique({ where: { id: input.psychologistId }, select: { name: true } });
  const notes = bookingNotes(appt, me.name, psych?.name ?? "your psychologist");
  await notify(prisma, input.psychologistId, notes.toPsychologist);
  await notify(prisma, me.id, notes.toPatient);
  return NextResponse.json(appt, { status: 201 });
});
