import { Prisma, type PrismaClient } from "@prisma/client";
import { demoMismatch } from "./access.ts";
import { HttpError } from "./http.ts";
import { bookingProblem, SESSION_MINUTES } from "./slots.ts";

const MINUTE = 60_000;

/**
 * Books a session safely. The checks and the insert run in one SERIALIZABLE transaction, so two people
 * clicking the same slot at the same moment can't both get it: Postgres aborts one, and we retry it,
 * after which it sees the other booking and gets a clear "just been booked" message.
 */
export async function bookAppointment(
  prisma: PrismaClient,
  input: { patientId: string; psychologistId: string; startsAt: Date; reason?: string },
  now = new Date(),
) {
  for (let attempt = 1; ; attempt++) {
    try {
      return await prisma.$transaction(async (tx) => {
        const psych = await tx.psychologistProfile.findUnique({
          where: { userId: input.psychologistId },
          include: { availability: true, user: { select: { status: true, isDemo: true } } },
        });
        if (!psych || psych.verification !== "APPROVED" || psych.user.status !== "ACTIVE") {
          throw new HttpError(404, "This psychologist isn't taking bookings.");
        }
        const patient = await tx.user.findUnique({ where: { id: input.patientId }, select: { isDemo: true } });
        const mixed = demoMismatch(patient?.isDemo ?? false, psych.user.isDemo);
        if (mixed) throw new HttpError(403, mixed);
        const end = new Date(input.startsAt.getTime() + SESSION_MINUTES * MINUTE);
        const dayStart = new Date(input.startsAt.getTime() - 24 * 60 * MINUTE);
        const dayEnd = new Date(input.startsAt.getTime() + 24 * 60 * MINUTE);
        const busy = await tx.appointment.findMany({
          where: {
            status: "BOOKED",
            startsAt: { gte: dayStart, lte: dayEnd },
            OR: [{ psychologistId: input.psychologistId }, { patientId: input.patientId }],
          },
          select: { startsAt: true, endsAt: true, patientId: true, psychologistId: true },
        });
        const psychBusy = busy.filter((b) => b.psychologistId === input.psychologistId);
        const problem = bookingProblem(psych.availability, psychBusy, input.startsAt, now);
        if (problem) throw new HttpError(problem.includes("just been booked") ? 409 : 422, problem);
        const patientClash = busy.some((b) => b.patientId === input.patientId && b.startsAt < end && input.startsAt < b.endsAt);
        if (patientClash) throw new HttpError(409, "You already have a session at that time.");
        return tx.appointment.create({
          data: { patientId: input.patientId, psychologistId: input.psychologistId, startsAt: input.startsAt, endsAt: end, reason: input.reason || null },
        });
      }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
    } catch (err) {
      const conflict = err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2034";
      if (conflict && attempt < 4) continue;
      if (conflict) throw new HttpError(409, "That time has just been booked. Please pick another.");
      throw err;
    }
  }
}
