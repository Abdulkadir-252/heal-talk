import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { createSession, verifyPassword } from "@/lib/auth.ts";
import { prisma } from "@/lib/db.ts";
import { clientIp, HttpError, parseBody, route } from "@/lib/http.ts";
import { loginLimiter } from "@/lib/limits.ts";
import { loginSchema } from "@/lib/validation.ts";

// Compared against when the email is unknown, so both cases take the same time.
const DUMMY_HASH = bcrypt.hashSync("not-a-real-password", 12);

export const POST = route(async (req: Request) => {
  const limit = loginLimiter(clientIp(req));
  if (!limit.ok) throw new HttpError(429, `Too many sign-in attempts. Try again in ${limit.retryAfterSec} seconds.`);
  const { email, password } = await parseBody(req, loginSchema);
  const user = await prisma.user.findUnique({ where: { email } });
  const ok = await verifyPassword(password, user?.passwordHash ?? DUMMY_HASH);
  if (!user || !ok) throw new HttpError(401, "Email or password is incorrect.");
  if (user.status !== "ACTIVE") throw new HttpError(403, "This account is suspended. Contact support.");
  await createSession(user.id);
  return NextResponse.json({ id: user.id, role: user.role });
});
