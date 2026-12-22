import { NextResponse } from "next/server";
import { sessionCookie } from "@/lib/auth.ts";
import { prisma } from "@/lib/db.ts";
import { exchangeCode, OAUTH_COOKIE, openPending, siteOrigin } from "@/lib/google.ts";
import { googleSignIn } from "@/lib/googleAccount.ts";

// Step 2: Google sends the browser back here with a one-time code.
export async function GET(req: Request) {
  const origin = siteOrigin(req);
  const url = new URL(req.url);
  const fail = (code: string) => {
    const res = NextResponse.redirect(`${origin}/login?error=${code}`, 303);
    res.cookies.delete({ name: OAUTH_COOKIE, path: "/api/auth/google" });
    return res;
  };

  const cookie = req.headers.get("cookie")?.split(/;\s*/).find((c) => c.startsWith(`${OAUTH_COOKIE}=`))?.slice(OAUTH_COOKIE.length + 1);
  const pending = await openPending(cookie);
  const code = url.searchParams.get("code");
  // A missing or different state means this callback didn't start from our own button: refuse it.
  if (!pending || !code || url.searchParams.get("state") !== pending.state) return fail("failed");

  try {
    const claims = await exchangeCode(code, pending, origin);
    const result = await googleSignIn(prisma, claims);
    if ("error" in result) return fail(result.error);
    const res = NextResponse.redirect(`${origin}${result.user.role === "ADMIN" ? "/admin" : "/dashboard"}`, 303);
    res.cookies.set(await sessionCookie(result.user.id));
    res.cookies.delete({ name: OAUTH_COOKIE, path: "/api/auth/google" });
    return res;
  } catch (err) {
    console.error("Google sign-in failed:", (err as Error).message);
    return fail("failed");
  }
}
