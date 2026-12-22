import { prisma } from "./db.ts";
import type { PsychSummary } from "@/components/PsychCard.tsx";

export async function listPsychologists(filter: { q?: string; specialty?: string; language?: string } = {}): Promise<PsychSummary[]> {
  const rows = await prisma.psychologistProfile.findMany({
    where: {
      verification: "APPROVED",
      user: { status: "ACTIVE", ...(filter.q ? { name: { contains: filter.q, mode: "insensitive" } } : {}) },
      ...(filter.specialty ? { specialties: { has: filter.specialty } } : {}),
      ...(filter.language ? { languages: { has: filter.language } } : {}),
    },
    include: { user: { select: { name: true, isDemo: true } } },
    orderBy: { yearsExperience: "desc" },
  });
  return rows.map((r) => ({
    userId: r.userId, name: r.user.name, title: r.title, bio: r.bio, specialties: r.specialties, languages: r.languages,
    sessionPrice: r.sessionPrice, yearsExperience: r.yearsExperience, isDemo: r.user.isDemo,
  }));
}
