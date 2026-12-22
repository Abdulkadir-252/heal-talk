import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth.ts";
import { prisma } from "@/lib/db.ts";
import { HttpError, parseBody, route } from "@/lib/http.ts";
import { accountSchema } from "@/lib/validation.ts";

// Everyone's own profile details: name, phone and preferred session language.
export const PUT = route(async (req: Request) => {
  const me = await requireUser();
  if (me.isDemo) throw new HttpError(403, "Demo accounts are read-only. Create your own account to edit a profile.");
  const input = await parseBody(req, accountSchema);
  await prisma.user.update({
    where: { id: me.id },
    data: { name: input.name, phone: input.phone || null, language: input.language || null },
  });
  return NextResponse.json({ ok: true });
});
