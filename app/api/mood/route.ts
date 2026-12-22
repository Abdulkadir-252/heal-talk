import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth.ts";
import { CRISIS_MESSAGE, detectCrisis } from "@/lib/crisis.ts";
import { prisma } from "@/lib/db.ts";
import { HttpError, parseBody, route } from "@/lib/http.ts";
import { moodSchema } from "@/lib/validation.ts";

export const POST = route(async (req: Request) => {
  const me = await requireUser("PATIENT");
  const input = await parseBody(req, moodSchema);
  const since = new Date(Date.now() - 6 * 3_600_000);
  const recent = await prisma.moodEntry.count({ where: { userId: me.id, createdAt: { gte: since } } });
  if (recent >= 3) throw new HttpError(429, "You've checked in a few times already today. Come back later.");
  const entry = await prisma.moodEntry.create({ data: { userId: me.id, mood: input.mood, note: input.note || null } });
  const crisis = input.mood === 1 || (input.note ? detectCrisis(input.note) : false);
  return NextResponse.json({ entry, crisis: crisis ? CRISIS_MESSAGE : null }, { status: 201 });
});
