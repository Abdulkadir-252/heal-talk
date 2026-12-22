import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { signInProblem } from "@/lib/access.ts";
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
  const user = await prisma.user.findUnique({ where: { email }, include: { psychologist: { select: { verification: true } } } });
  // Accounts made with Google have no password, so they always fail here (same timing as a wrong password).
  const ok = await verifyPassword(password, user?.passwordHash ?? DUMMY_HASH);
  if (!user || !user.passwordHash || !ok) throw new HttpError(401, "Email or password is incorrect.");
  // Checked only after the password, so these messages never reveal anything to a stranger.
  const problem = signInProblem(user);
  if (problem) throw new HttpError(403, problem);
  await createSession(user.id);
  return NextResponse.json({ id: user.id, role: user.role });
});
