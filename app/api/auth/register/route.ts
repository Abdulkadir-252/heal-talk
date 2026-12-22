import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { ownerAdminEmail } from "@/lib/access.ts";
import { createSession, hashPassword } from "@/lib/auth.ts";
import { prisma } from "@/lib/db.ts";
import { clientIp, HttpError, parseBody, route } from "@/lib/http.ts";
import { registerLimiter } from "@/lib/limits.ts";
import { notify } from "@/lib/notify.ts";
import { registerSchema } from "@/lib/validation.ts";

// Patients are signed in straight away. Psychologists are applicants: they can sign in only after
// the admin has checked their licence, so they get no session here and the admin is told.
export const POST = route(async (req: Request) => {
  const limit = registerLimiter(clientIp(req));
  if (!limit.ok) throw new HttpError(429, `Too many sign-ups from this network. Try again in ${limit.retryAfterSec} seconds.`);
  const input = await parseBody(req, registerSchema);
  if (input.role === "PSYCHOLOGIST" && (!input.title || !input.licenseNumber)) {
    throw new HttpError(400, "Psychologists need a professional title and a licence number.");
  }
  if (input.email === ownerAdminEmail()) throw new HttpError(409, "An account with this email already exists.");
  try {
    const user = await prisma.user.create({
      data: {
        email: input.email, name: input.name, role: input.role, passwordHash: await hashPassword(input.password),
        psychologist: input.role === "PSYCHOLOGIST" ? {
          create: {
            title: input.title!, licenseNumber: input.licenseNumber!, bio: "", specialties: [], languages: [],
            sessionPrice: 0, yearsExperience: 0, verification: "PENDING",
          },
        } : undefined,
      },
    });
    if (input.role === "PSYCHOLOGIST") {
      const admin = await adminUser();
      if (admin) {
        await notify(prisma, admin.id, {
          kind: "APPLICATION",
          title: `New psychologist application: ${input.name}`,
          body: `${input.title}, licence ${input.licenseNumber}. Check the licence, then approve or reject the application.`,
          link: "/admin",
        });
      }
      return NextResponse.json({ id: user.id, role: user.role, pending: true }, { status: 201 });
    }
    await createSession(user.id);
    return NextResponse.json({ id: user.id, role: user.role }, { status: 201 });
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
      throw new HttpError(409, "An account with this email already exists.");
    }
    throw err;
  }
});

async function adminUser() {
  const email = ownerAdminEmail();
  return email ? prisma.user.findFirst({ where: { email, role: "ADMIN" }, select: { id: true } }) : null;
}
