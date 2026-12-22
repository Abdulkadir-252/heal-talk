import { NextResponse } from "next/server";
import { destroySession, requireUser } from "@/lib/auth.ts";
import { prisma } from "@/lib/db.ts";
import { HttpError, route } from "@/lib/http.ts";

// Deletes the account and, through database cascades, everything linked to it.
export const DELETE = route(async () => {
  const me = await requireUser();
  if (me.isDemo) throw new HttpError(403, "Demo accounts can't be deleted. They reset on every deploy.");
  await prisma.user.delete({ where: { id: me.id } });
  await destroySession();
  return NextResponse.json({ ok: true });
});
