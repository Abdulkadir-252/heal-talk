import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth.ts";
import { prisma } from "@/lib/db.ts";
import { HttpError, parseBody, route } from "@/lib/http.ts";
import { verifySchema } from "@/lib/validation.ts";

export const PATCH = route(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const admin = await requireUser("ADMIN");
  if (admin.isDemo) throw new HttpError(403, "The demo admin can look around but can't change anything.");
  const { id } = await ctx.params;
  const { decision } = await parseBody(req, verifySchema);
  const profile = await prisma.psychologistProfile.findUnique({ where: { userId: id } });
  if (!profile) throw new HttpError(404, "Psychologist not found.");
  await prisma.$transaction([
    prisma.psychologistProfile.update({ where: { userId: id }, data: { verification: decision } }),
    prisma.auditLog.create({ data: { actorId: admin.id, action: `psychologist.${decision.toLowerCase()}`, targetId: id } }),
  ]);
  return NextResponse.json({ ok: true });
});
