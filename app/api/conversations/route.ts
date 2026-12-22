import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth.ts";
import { prisma } from "@/lib/db.ts";
import { demoMismatch } from "@/lib/access.ts";
import { HttpError, parseBody, route } from "@/lib/http.ts";
import { openConversationSchema } from "@/lib/validation.ts";

// Opens (or finds) the private thread between a patient and an approved psychologist.
export const POST = route(async (req: Request) => {
  const me = await requireUser("PATIENT", "PSYCHOLOGIST");
  const { withUserId } = await parseBody(req, openConversationSchema);
  const other = await prisma.user.findUnique({ where: { id: withUserId }, include: { psychologist: true } });
  if (!other || other.status !== "ACTIVE") throw new HttpError(404, "That person isn't available.");
  let patientId: string, psychologistId: string;
  if (me.role === "PATIENT") {
    if (other.role !== "PSYCHOLOGIST" || other.psychologist?.verification !== "APPROVED") throw new HttpError(404, "That psychologist isn't available.");
    const mixed = demoMismatch(me.isDemo, other.isDemo);
    if (mixed) throw new HttpError(403, mixed);
    patientId = me.id; psychologistId = other.id;
  } else {
    // A psychologist can only message patients who have booked with them.
    const booked = await prisma.appointment.findFirst({ where: { psychologistId: me.id, patientId: other.id } });
    if (!booked) throw new HttpError(403, "You can message patients once they've booked a session with you.");
    patientId = other.id; psychologistId = me.id;
  }
  const conv = await prisma.conversation.upsert({
    where: { patientId_psychologistId: { patientId, psychologistId } },
    create: { patientId, psychologistId },
    update: {},
  });
  return NextResponse.json({ id: conv.id });
});
