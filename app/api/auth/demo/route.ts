import { NextResponse } from "next/server";
import { z } from "zod";
import { createSession } from "@/lib/auth.ts";
import { prisma } from "@/lib/db.ts";
import { DEMO_ACCOUNTS } from "@/lib/demo.ts";
import { HttpError, parseBody, route } from "@/lib/http.ts";

// One-click sign-in to a public demo account, so visitors can try every role.
export const POST = route(async (req: Request) => {
  const { role } = await parseBody(req, z.object({ role: z.enum(["patient", "psychologist", "admin"]) }));
  const user = await prisma.user.findUnique({ where: { email: DEMO_ACCOUNTS[role] } });
  if (!user?.isDemo) throw new HttpError(404, "Demo accounts aren't set up on this server.");
  await createSession(user.id);
  return NextResponse.json({ id: user.id, role: user.role });
});
