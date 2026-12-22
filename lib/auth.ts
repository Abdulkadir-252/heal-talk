import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import type { Role, User } from "@prisma/client";
import { signInProblem } from "./access.ts";
import { prisma } from "./db.ts";
import { HttpError } from "./http.ts";
import { SESSION_COOKIE, SESSION_MAX_AGE_SECONDS, signSession, verifySession } from "./session.ts";

export const hashPassword = (pw: string) => bcrypt.hash(pw, 12);
export const verifyPassword = (pw: string, hash: string) => bcrypt.compare(pw, hash);

/** The session cookie, for routes that set it on their own response (such as a redirect). */
export async function sessionCookie(userId: string) {
  return {
    name: SESSION_COOKIE,
    value: await signSession(userId),
    httpOnly: true, // JavaScript can't read it, so an XSS bug can't steal it
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const, // not sent on cross-site POSTs (CSRF protection)
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
  };
}

export async function createSession(userId: string): Promise<void> {
  (await cookies()).set(await sessionCookie(userId));
}

export async function destroySession(): Promise<void> {
  (await cookies()).delete(SESSION_COOKIE);
}

export type SessionUser = Pick<User, "id" | "name" | "email" | "role" | "isDemo">;

/**
 * The signed-in user, or null. The sign-in rules run on every request, so suspending someone,
 * rejecting a psychologist or changing ADMIN_EMAIL signs that person out everywhere at once.
 */
export async function getSessionUser(): Promise<SessionUser | null> {
  const id = await verifySession((await cookies()).get(SESSION_COOKIE)?.value);
  if (!id) return null;
  const user = await prisma.user.findUnique({ where: { id }, select: {
    id: true, name: true, email: true, role: true, isDemo: true, status: true, psychologist: { select: { verification: true } },
  } });
  if (!user || signInProblem(user)) return null;
  return { id: user.id, name: user.name, email: user.email, role: user.role, isDemo: user.isDemo };
}

export async function requireUser(...roles: Role[]): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) throw new HttpError(401, "Please sign in first.");
  if (roles.length && !roles.includes(user.role)) throw new HttpError(403, "Your account can't do that.");
  return user;
}
