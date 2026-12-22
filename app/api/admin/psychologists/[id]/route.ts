import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth.ts";
import { prisma } from "@/lib/db.ts";
import { HttpError, parseBody, route } from "@/lib/http.ts";
import { notify } from "@/lib/notify.ts";
import { verifySchema } from "@/lib/validation.ts";

// The admin approves or rejects a psychologist's application. Approval is what lets them sign in.
export const PATCH = route(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const admin = await requireUser("ADMIN");
  const { id } = await ctx.params;
  const { decision } = await parseBody(req, verifySchema);
  const profile = await prisma.psychologistProfile.findUnique({ where: { userId: id } });
  if (!profile) throw new HttpError(404, "Psychologist not found.");
  await prisma.$transaction([
    prisma.psychologistProfile.update({ where: { userId: id }, data: { verification: decision } }),
    prisma.auditLog.create({ data: { actorId: admin.id, action: `psychologist.${decision.toLowerCase()}`, targetId: id } }),
  ]);
  await notify(prisma, id, decision === "APPROVED" ? {
    kind: "VERIFIED",
    title: "Your Heal Talk application is approved",
    body: "Welcome to Heal Talk. Sign in to write your profile and set your weekly hours. Patients can find you once your profile is complete.",
    link: "/settings",
  } : {
    kind: "VERIFIED",
    title: "Your Heal Talk application wasn't approved",
    body: "We couldn't verify your licence. If you think this is a mistake, contact Heal Talk with your licence details.",
    link: "/",
  });
  return NextResponse.json({ ok: true });
});
