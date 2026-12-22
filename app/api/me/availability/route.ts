import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth.ts";
import { prisma } from "@/lib/db.ts";
import { HttpError, parseBody, route } from "@/lib/http.ts";
import { rulesProblem } from "@/lib/slots.ts";
import { availabilitySchema } from "@/lib/validation.ts";

export const PUT = route(async (req: Request) => {
  const me = await requireUser("PSYCHOLOGIST");
  if (me.isDemo) throw new HttpError(403, "The demo psychologist's hours are read-only. Create your own account to set yours.");
  const { rules } = await parseBody(req, availabilitySchema);
  const problem = rulesProblem(rules);
  if (problem) throw new HttpError(422, problem);
  await prisma.$transaction([
    prisma.availabilityRule.deleteMany({ where: { psychologistId: me.id } }),
    prisma.availabilityRule.createMany({ data: rules.map((r) => ({ ...r, psychologistId: me.id })) }),
  ]);
  return NextResponse.json({ ok: true });
});
