import { NextResponse } from "next/server";
import { authorizeUrl, googleConfig, oauthCookie, pkceChallenge, randomToken, redirectUri, sealPending, siteOrigin } from "@/lib/google.ts";
import { clientIp } from "@/lib/http.ts";
import { loginLimiter } from "@/lib/limits.ts";

// Step 1 of "Continue with Google": remember state, nonce and PKCE verifier, then send the browser to Google.
export async function GET(req: Request) {
  const origin = siteOrigin(req);
  const cfg = googleConfig();
  if (!cfg) return NextResponse.redirect(`${origin}/login?error=disabled`, 303);
  if (!loginLimiter(clientIp(req)).ok) return NextResponse.redirect(`${origin}/login?error=failed`, 303);
  const pending = { state: randomToken(), nonce: randomToken(), verifier: randomToken(48) };
  const res = NextResponse.redirect(authorizeUrl({
    clientId: cfg.clientId, redirectUri: redirectUri(origin), state: pending.state, nonce: pending.nonce,
    challenge: await pkceChallenge(pending.verifier),
  }), 303);
  res.cookies.set(oauthCookie(await sealPending(pending), origin.startsWith("https://")));
  return res;
}
