import { NextResponse } from "next/server";
import { prisma } from "@/lib/db.ts";
import { HttpError, route } from "@/lib/http.ts";
import { computeSlots } from "@/lib/slots.ts";

export const GET = route(async (_req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const { id } = await ctx.params;
  const psych = await prisma.psychologistProfile.findUnique({ where: { userId: id }, include: { availability: true } });
  if (!psych || psych.verification !== "APPROVED") throw new HttpError(404, "Psychologist not found.");
  const now = new Date();
  const busy = await prisma.appointment.findMany({
    where: { psychologistId: id, status: "BOOKED", endsAt: { gte: now } },
    select: { startsAt: true, endsAt: true },
  });
  const slots = computeSlots(psych.availability, busy, now, 14);
  return NextResponse.json({ slots: slots.map((s) => s.toISOString()) });
});
