import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth.ts";
import { prisma } from "@/lib/db.ts";
import { HttpError, parseBody, route } from "@/lib/http.ts";
import { profileSchema } from "@/lib/validation.ts";

export const PUT = route(async (req: Request) => {
  const me = await requireUser("PSYCHOLOGIST");
  if (me.isDemo) throw new HttpError(403, "The demo psychologist's profile is read-only. Create your own account to edit one.");
  const input = await parseBody(req, profileSchema);
  await prisma.psychologistProfile.update({ where: { userId: me.id }, data: input });
  return NextResponse.json({ ok: true });
});
