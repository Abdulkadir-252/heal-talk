// Who may sign in. One place for the rules, used by password sign-in, Google sign-in,
// every request (so a change takes effect at once) and the real-time server.
//
// - There is exactly one admin: the account whose email is ADMIN_EMAIL. Any other account with the
//   admin role is refused, so nobody can become an admin by editing the database or a demo button.
// - Psychologists can sign in only after the admin has approved their licence.

export type AccessCheck = {
  role: "PATIENT" | "PSYCHOLOGIST" | "ADMIN";
  status: "ACTIVE" | "SUSPENDED";
  email: string;
  psychologist?: { verification: "PENDING" | "APPROVED" | "REJECTED" } | null;
};

/** The owner's admin email from the environment, normalised; null when none is set. */
export function ownerAdminEmail(env: Record<string, string | undefined> = process.env): string | null {
  const email = env.ADMIN_EMAIL?.trim().toLowerCase();
  return email ? email : null;
}

export const ACCESS_MESSAGES = {
  suspended: "This account is suspended. Contact support if you think this is a mistake.",
  notAdmin: "This account can't sign in.",
  pending: "Thanks for applying. You can sign in once our team has checked your licence and approved your profile.",
  rejected: "Your application wasn't approved. Contact support if you think this is a mistake.",
} as const;

/** Why this account may not sign in right now, or null if it may. */
export function signInProblem(user: AccessCheck, adminEmail: string | null = ownerAdminEmail()): string | null {
  if (user.status !== "ACTIVE") return ACCESS_MESSAGES.suspended;
  if (user.role === "ADMIN" && (!adminEmail || user.email.toLowerCase() !== adminEmail)) return ACCESS_MESSAGES.notAdmin;
  if (user.role === "PSYCHOLOGIST") {
    const v = user.psychologist?.verification;
    if (v === "REJECTED") return ACCESS_MESSAGES.rejected;
    if (v !== "APPROVED") return ACCESS_MESSAGES.pending;
  }
  return null;
}

/** Demo accounts and real accounts never meet: no bookings or messages across the line. */
export function demoMismatch(patientIsDemo: boolean, psychologistIsDemo: boolean): string | null {
  if (patientIsDemo === psychologistIsDemo) return null;
  return patientIsDemo
    ? "Demo accounts can only book and message the example psychologists."
    : "This is an example profile for trying the demo, so it can't be booked or messaged. Please choose another psychologist.";
}
