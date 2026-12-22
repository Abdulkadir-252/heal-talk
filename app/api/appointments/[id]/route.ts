import { NextResponse } from "next/server";
import { canCancel, canComplete } from "@/lib/appointments.ts";
import { requireUser } from "@/lib/auth.ts";
import { prisma } from "@/lib/db.ts";
import { emitTo } from "@/lib/emit.ts";
import { HttpError, parseBody, route } from "@/lib/http.ts";
import { cancellationNote, notify } from "@/lib/notify.ts";
import { appointmentActionSchema } from "@/lib/validation.ts";

export const PATCH = route(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const me = await requireUser();
  const { id } = await ctx.params;
  const { action } = await parseBody(req, appointmentActionSchema);
  const appt = await prisma.appointment.findUnique({ where: { id } });
  if (!appt) throw new HttpError(404, "Appointment not found.");
  const now = new Date();
  const problem = action === "cancel" ? canCancel(appt, me.id, now) : canComplete(appt, me.id, now);
  if (problem) throw new HttpError(appt.patientId === me.id || appt.psychologistId === me.id ? 422 : 404, problem);
  // The status check in `where` stops two people changing the same appointment at once.
  const updated = await prisma.appointment.updateMany({
    where: { id, status: "BOOKED" },
    data: action === "cancel" ? { status: "CANCELLED", cancelledById: me.id } : { status: "COMPLETED" },
  });
  if (updated.count === 0) throw new HttpError(409, "This appointment was changed a moment ago. Refresh to see it.");
  for (const uid of [appt.patientId, appt.psychologistId]) emitTo(`user:${uid}`, "appointments:changed", { id });
  if (action === "cancel") {
    const other = appt.patientId === me.id ? appt.psychologistId : appt.patientId;
    await notify(prisma, other, cancellationNote(appt, me.name));
  }
  return NextResponse.json({ ok: true });
});
