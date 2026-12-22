import { prisma } from "./db.ts";

export function upcomingFor(userId: string, role: "PATIENT" | "PSYCHOLOGIST", take = 20) {
  const now = new Date(Date.now() - 60 * 60_000);
  return prisma.appointment.findMany({
    where: { [role === "PATIENT" ? "patientId" : "psychologistId"]: userId, status: "BOOKED", endsAt: { gte: now } },
    orderBy: { startsAt: "asc" },
    take,
    include: { patient: { select: { id: true, name: true } }, psychologist: { select: { id: true, name: true } } },
  });
}
