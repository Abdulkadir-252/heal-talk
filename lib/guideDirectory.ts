// The live directory the site guide answers from: every listed psychologist with their next free time.
// Cached for a minute, because the guide is public and each question would otherwise query the database.
import { prisma } from "./db.ts";
import type { GuidePsych } from "./guide.ts";
import { computeSlots } from "./slots.ts";

let cache: { at: number; dir: GuidePsych[] } | null = null;
const TTL_MS = 60_000;

export async function guideDirectory(now = new Date()): Promise<GuidePsych[]> {
  if (cache && now.getTime() - cache.at < TTL_MS) return cache.dir;
  const rows = await prisma.psychologistProfile.findMany({
    where: { verification: "APPROVED", bio: { not: "" }, user: { status: "ACTIVE" } },
    include: { availability: true, user: { select: { name: true, isDemo: true } } },
    orderBy: [{ user: { isDemo: "asc" } }, { yearsExperience: "desc" }],
    take: 40,
  });
  const busy = await prisma.appointment.findMany({
    where: { status: "BOOKED", endsAt: { gte: now }, psychologistId: { in: rows.map((r) => r.userId) } },
    select: { psychologistId: true, startsAt: true, endsAt: true },
  });
  const dir = rows.map((r) => ({
    id: r.userId, name: r.user.name, title: r.title, specialties: r.specialties, languages: r.languages,
    price: r.sessionPrice, years: r.yearsExperience, isDemo: r.user.isDemo,
    nextFree: computeSlots(r.availability, busy.filter((b) => b.psychologistId === r.userId), now, 14)[0] ?? null,
  }));
  cache = { at: now.getTime(), dir };
  return dir;
}
