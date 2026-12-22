import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth.ts";
import { prisma } from "@/lib/db.ts";
import { HttpError, parseBody, route } from "@/lib/http.ts";
import { userStatusSchema } from "@/lib/validation.ts";

export const PATCH = route(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const admin = await requireUser("ADMIN");
  if (admin.isDemo) throw new HttpError(403, "The demo admin can look around but can't change anything.");
  const { id } = await ctx.params;
  if (id === admin.id) throw new HttpError(422, "You can't suspend your own account.");
  const { status } = await parseBody(req, userStatusSchema);
  const user = await prisma.user.findUnique({ where: { id } });
  if (!user) throw new HttpError(404, "User not found.");
  await prisma.$transaction([
    prisma.user.update({ where: { id }, data: { status } }),
    prisma.auditLog.create({ data: { actorId: admin.id, action: `user.${status.toLowerCase()}`, targetId: id } }),
  ]);
  return NextResponse.json({ ok: true });
});
