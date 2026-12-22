import { prisma } from "./db.ts";
import type { PsychSummary } from "@/components/PsychCard.tsx";
import { photoUrl } from "./photo.ts";

export async function listPsychologists(filter: { q?: string; specialty?: string; language?: string } = {}): Promise<PsychSummary[]> {
  const rows = await prisma.psychologistProfile.findMany({
    where: {
      verification: "APPROVED",
      bio: { not: "" }, // newly approved psychologists appear once they've written their profile
      user: { status: "ACTIVE", ...(filter.q ? { name: { contains: filter.q, mode: "insensitive" } } : {}) },
      ...(filter.specialty ? { specialties: { has: filter.specialty } } : {}),
      ...(filter.language ? { languages: { has: filter.language } } : {}),
    },
    include: { user: { select: { name: true, isDemo: true } } },
    orderBy: [{ user: { isDemo: "asc" } }, { yearsExperience: "desc" }],
  });
  return rows.map((r) => ({
    userId: r.userId, name: r.user.name, title: r.title, bio: r.bio, specialties: r.specialties, languages: r.languages,
    sessionPrice: r.sessionPrice, yearsExperience: r.yearsExperience, isDemo: r.user.isDemo, photo: photoUrl(r.userId, r.photoUpdatedAt),
  }));
}

/** The soonest bookable session across the listed psychologists, for the home page. */
export async function nextFreeSession(now = new Date()): Promise<{ userId: string; name: string; startsAt: Date; isDemo: boolean } | null> {
  const { computeSlots } = await import("./slots.ts");
  const rows = await prisma.psychologistProfile.findMany({
    where: { verification: "APPROVED", bio: { not: "" }, user: { status: "ACTIVE" } },
    include: { availability: true, user: { select: { name: true, isDemo: true } } },
    take: 20,
  });
  const busy = await prisma.appointment.findMany({
    where: { status: "BOOKED", endsAt: { gte: now }, psychologistId: { in: rows.map((r) => r.userId) } },
    select: { psychologistId: true, startsAt: true, endsAt: true },
  });
  type Next = { userId: string; name: string; startsAt: Date; isDemo: boolean };
  const best: { real: Next | null; demo: Next | null } = { real: null, demo: null };
  for (const r of rows) {
    const first = computeSlots(r.availability, busy.filter((b) => b.psychologistId === r.userId), now, 7)[0];
    const key = r.user.isDemo ? "demo" : "real";
    if (first && (!best[key] || first < best[key]!.startsAt)) best[key] = { userId: r.userId, name: r.user.name, startsAt: first, isDemo: r.user.isDemo };
  }
  // Real psychologists come first; the example profiles only fill in while there are none.
  return best.real ?? best.demo;
}
