// Signed session tokens, shared by the Next.js routes and the Socket.io server.
import { jwtVerify, SignJWT } from "jose";

export const SESSION_COOKIE = "ht_session";
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7;

function key(): Uint8Array {
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.length < 32) throw new Error("AUTH_SECRET must be a random string of at least 32 characters");
  return new TextEncoder().encode(secret);
}

export function signSession(userId: string): Promise<string> {
  return new SignJWT({}).setProtectedHeader({ alg: "HS256" }).setSubject(userId).setIssuedAt()
    .setExpirationTime(`${SESSION_MAX_AGE_SECONDS}s`).sign(key());
}

export async function verifySession(token: string | undefined): Promise<string | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, key(), { algorithms: ["HS256"] });
    return payload.sub ?? null;
  } catch {
    return null;
  }
}

export function readCookie(header: string | undefined, name: string): string | undefined {
  if (!header) return undefined;
  for (const part of header.split(";")) {
    const [k, ...v] = part.trim().split("=");
    if (k === name) return decodeURIComponent(v.join("="));
  }
  return undefined;
}
