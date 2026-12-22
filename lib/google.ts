// "Continue with Google": the OAuth 2.0 authorisation-code flow with PKCE, plus OpenID Connect.
// Switched on by GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET (a Google Cloud "Web application" client
// whose redirect URI is {APP_URL}/api/auth/google/callback).
//
// Safety: a random state (stops cross-site forgery of the callback), a PKCE verifier (a stolen code is
// useless), and a nonce checked inside Google's signed ID token, whose signature, issuer, audience and
// expiry are verified against Google's published keys. The three values travel in a short-lived,
// signed, httpOnly cookie, so the server keeps no state between the two requests.
import { createRemoteJWKSet, jwtVerify, SignJWT } from "jose";

export const OAUTH_COOKIE = "ht_oauth";
const OAUTH_MAX_AGE = 10 * 60;
const AUTH_URL = "https://accounts.google.com/o/oauth2/v2/auth";
const TOKEN_URL = "https://oauth2.googleapis.com/token";
const GOOGLE_KEYS = createRemoteJWKSet(new URL("https://www.googleapis.com/oauth2/v3/certs"));

export type GoogleClaims = { sub: string; email: string; emailVerified: boolean; name: string };
type Pending = { state: string; nonce: string; verifier: string };

export function googleConfig(env: Record<string, string | undefined> = process.env) {
  const clientId = env.GOOGLE_CLIENT_ID?.trim();
  const clientSecret = env.GOOGLE_CLIENT_SECRET?.trim();
  return clientId && clientSecret ? { clientId, clientSecret } : null;
}

export const googleEnabled = () => googleConfig() !== null;

/** The public address of the site, for the redirect URI. APP_URL wins; otherwise the proxy's headers. */
export function siteOrigin(req: Request, env: Record<string, string | undefined> = process.env): string {
  if (env.APP_URL) return env.APP_URL.replace(/\/+$/, "");
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host") ?? new URL(req.url).host;
  const proto = req.headers.get("x-forwarded-proto") ?? new URL(req.url).protocol.replace(":", "");
  return `${proto}://${host}`;
}

export const redirectUri = (origin: string) => `${origin}/api/auth/google/callback`;

export function randomToken(bytes = 32): string {
  return Buffer.from(crypto.getRandomValues(new Uint8Array(bytes))).toString("base64url");
}

export async function pkceChallenge(verifier: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier));
  return Buffer.from(digest).toString("base64url");
}

export function authorizeUrl(p: { clientId: string; redirectUri: string; state: string; nonce: string; challenge: string }): string {
  const url = new URL(AUTH_URL);
  url.search = new URLSearchParams({
    client_id: p.clientId, redirect_uri: p.redirectUri, response_type: "code", scope: "openid email profile",
    state: p.state, nonce: p.nonce, code_challenge: p.challenge, code_challenge_method: "S256", prompt: "select_account",
  }).toString();
  return url.toString();
}

function secret(): Uint8Array {
  const s = process.env.AUTH_SECRET;
  if (!s || s.length < 32) throw new Error("AUTH_SECRET must be a random string of at least 32 characters");
  return new TextEncoder().encode(s);
}

export async function sealPending(p: Pending): Promise<string> {
  return new SignJWT(p).setProtectedHeader({ alg: "HS256" }).setAudience("google-oauth").setIssuedAt()
    .setExpirationTime(`${OAUTH_MAX_AGE}s`).sign(secret());
}

export async function openPending(token: string | undefined): Promise<Pending | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret(), { algorithms: ["HS256"], audience: "google-oauth" });
    const { state, nonce, verifier } = payload as Partial<Pending>;
    return state && nonce && verifier ? { state, nonce, verifier } : null;
  } catch {
    return null;
  }
}

export const oauthCookie = (value: string, secure: boolean) => ({
  name: OAUTH_COOKIE, value, httpOnly: true, secure, sameSite: "lax" as const, path: "/api/auth/google", maxAge: OAUTH_MAX_AGE,
});

/** Swaps the one-time code for Google's ID token and returns its verified claims. */
export async function exchangeCode(code: string, pending: Pending, origin: string): Promise<GoogleClaims> {
  const cfg = googleConfig();
  if (!cfg) throw new Error("Google sign-in is not configured");
  const res = await fetch(TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code, client_id: cfg.clientId, client_secret: cfg.clientSecret, redirect_uri: redirectUri(origin),
      grant_type: "authorization_code", code_verifier: pending.verifier,
    }),
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) throw new Error(`Google token exchange failed (${res.status})`);
  const { id_token: idToken } = (await res.json()) as { id_token?: string };
  if (!idToken) throw new Error("Google returned no ID token");
  const { payload } = await jwtVerify(idToken, GOOGLE_KEYS, {
    issuer: ["https://accounts.google.com", "accounts.google.com"], audience: cfg.clientId,
  });
  if (payload.nonce !== pending.nonce) throw new Error("Google sign-in nonce mismatch");
  if (!payload.sub || typeof payload.email !== "string") throw new Error("Google returned no email");
  return {
    sub: payload.sub,
    email: payload.email.trim().toLowerCase(),
    emailVerified: payload.email_verified === true,
    name: typeof payload.name === "string" && payload.name.trim() ? payload.name.trim().slice(0, 80) : payload.email.split("@")[0],
  };
}
