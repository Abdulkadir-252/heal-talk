// Turns a verified Google identity into a Heal Talk account.
//  - Someone new becomes a patient. Psychologists still apply with the form (licence check), and once
//    approved they can use "Continue with Google" with the same Gmail address.
//  - An existing account with the same, Google-verified email is linked to that Google account.
//  - The same sign-in rules apply as for passwords (one admin, approved psychologists only).
import type { PrismaClient } from "@prisma/client";
import { ACCESS_MESSAGES, ownerAdminEmail, signInProblem } from "./access.ts";
import type { GoogleClaims } from "./google.ts";

export const GOOGLE_ERRORS = {
  failed: "Google sign-in didn't complete. Please try again.",
  unverified: "Your Google account's email address isn't verified, so we can't use it to sign in.",
  linked: "This email is already linked to a different Google account.",
  unavailable: "This account can't sign in with Google.",
  disabled: "Google sign-in isn't switched on for this site yet. Please use your email and password.",
  pending: ACCESS_MESSAGES.pending,
  rejected: ACCESS_MESSAGES.rejected,
  suspended: ACCESS_MESSAGES.suspended,
} as const;
export type GoogleError = keyof typeof GOOGLE_ERRORS;

const PROBLEM_CODES: Record<string, GoogleError> = {
  [ACCESS_MESSAGES.pending]: "pending",
  [ACCESS_MESSAGES.rejected]: "rejected",
  [ACCESS_MESSAGES.suspended]: "suspended",
  [ACCESS_MESSAGES.notAdmin]: "unavailable",
};

export async function googleSignIn(
  prisma: PrismaClient,
  claims: GoogleClaims,
): Promise<{ user: { id: string; role: string } } | { error: GoogleError }> {
  if (!claims.emailVerified) return { error: "unverified" };
  const include = { psychologist: { select: { verification: true } } } as const;
  let user = (await prisma.user.findUnique({ where: { googleSub: claims.sub }, include }))
    ?? (await prisma.user.findUnique({ where: { email: claims.email }, include }));

  if (user) {
    if (user.isDemo) return { error: "unavailable" };
    if (user.googleSub && user.googleSub !== claims.sub) return { error: "linked" };
    const problem = signInProblem(user);
    if (problem) return { error: PROBLEM_CODES[problem] ?? "unavailable" };
    if (!user.googleSub) user = await prisma.user.update({ where: { id: user.id }, data: { googleSub: claims.sub }, include });
    return { user: { id: user.id, role: user.role } };
  }

  // The owner's admin account is created from the server settings, never by signing in.
  if (claims.email === ownerAdminEmail()) return { error: "unavailable" };
  const created = await prisma.user.create({
    data: { email: claims.email, name: claims.name, role: "PATIENT", googleSub: claims.sub, passwordHash: null },
  });
  return { user: { id: created.id, role: created.role } };
}
