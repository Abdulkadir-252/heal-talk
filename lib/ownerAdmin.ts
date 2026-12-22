// Creates or updates the one admin account from the server's private settings:
//   ADMIN_EMAIL     the owner's email (a Gmail address works; they can also use "Continue with Google")
//   ADMIN_PASSWORD  their password, at least 12 characters. Optional when they only use Google.
//   ADMIN_NAME      the name shown in the app (default "Farxaan")
// Runs on every start, so changing ADMIN_PASSWORD in the host's settings changes the password.
// Any other account holding the admin role is suspended: there is only ever one admin.
import bcrypt from "bcryptjs";
import type { PrismaClient } from "@prisma/client";
import { ownerAdminEmail } from "./access.ts";

export const MIN_ADMIN_PASSWORD = 12;

export async function ensureOwnerAdmin(prisma: PrismaClient, env: Record<string, string | undefined> = process.env): Promise<string> {
  const email = ownerAdminEmail(env);
  // Whatever else happens, nobody but the owner keeps the admin role.
  const others = await prisma.user.updateMany({
    where: { role: "ADMIN", status: "ACTIVE", ...(email ? { NOT: { email } } : {}) },
    data: { status: "SUSPENDED" },
  });
  const note = others.count ? ` Suspended ${others.count} other admin account(s).` : "";
  if (!email) return `No ADMIN_EMAIL is set, so nobody can open the admin pages.${note}`;

  const password = env.ADMIN_PASSWORD ?? "";
  if (password && password.length < MIN_ADMIN_PASSWORD) {
    throw new Error(`ADMIN_PASSWORD must be at least ${MIN_ADMIN_PASSWORD} characters.`);
  }
  const name = env.ADMIN_NAME?.trim() || "Farxaan";
  const existing = await prisma.user.findUnique({ where: { email } });
  let passwordHash = existing?.passwordHash ?? null;
  if (password && !(passwordHash && (await bcrypt.compare(password, passwordHash)))) {
    passwordHash = await bcrypt.hash(password, 12);
  }
  if (existing) {
    await prisma.user.update({ where: { email }, data: { role: "ADMIN", status: "ACTIVE", isDemo: false, name, passwordHash } });
  } else {
    await prisma.user.create({ data: { email, name, role: "ADMIN", passwordHash } });
  }
  const how = passwordHash ? "a password" : "Google only (no ADMIN_PASSWORD set)";
  return `Admin account ready for ${name}, signing in with ${how}.${note}`;
}
