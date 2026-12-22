import assert from "node:assert/strict";
import { test } from "node:test";
import { authorizeUrl, googleConfig, openPending, pkceChallenge, randomToken, redirectUri, sealPending, siteOrigin } from "./google.ts";

process.env.AUTH_SECRET ??= "test-secret-that-is-long-enough-0123456789";

test("Google sign-in stays off until both settings are present", () => {
  assert.equal(googleConfig({}), null);
  assert.equal(googleConfig({ GOOGLE_CLIENT_ID: "id" }), null);
  assert.deepEqual(googleConfig({ GOOGLE_CLIENT_ID: " id ", GOOGLE_CLIENT_SECRET: "s" }), { clientId: "id", clientSecret: "s" });
});

test("PKCE challenge is the RFC 7636 S256 value", async () => {
  // Example from RFC 7636, appendix B.
  assert.equal(await pkceChallenge("dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk"), "E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM");
});

test("random tokens are long and unique", () => {
  const a = randomToken(), b = randomToken();
  assert.notEqual(a, b);
  assert.ok(a.length >= 43);
});

test("the authorisation URL asks for the right things", () => {
  const url = new URL(authorizeUrl({ clientId: "cid", redirectUri: "https://x.test/cb", state: "st", nonce: "nn", challenge: "ch" }));
  assert.equal(url.origin, "https://accounts.google.com");
  assert.equal(url.searchParams.get("scope"), "openid email profile");
  assert.equal(url.searchParams.get("code_challenge_method"), "S256");
  assert.equal(url.searchParams.get("state"), "st");
  assert.equal(url.searchParams.get("nonce"), "nn");
});

test("the pending sign-in survives the round trip and rejects tampering", async () => {
  const sealed = await sealPending({ state: "s", nonce: "n", verifier: "v" });
  assert.deepEqual(await openPending(sealed), { state: "s", nonce: "n", verifier: "v" });
  assert.equal(await openPending(sealed.slice(0, -2) + "xx"), null);
  assert.equal(await openPending(undefined), null);
});

test("the redirect address comes from APP_URL, else the proxy headers", () => {
  const req = new Request("http://localhost:10000/api/auth/google", { headers: { "x-forwarded-host": "heal.example", "x-forwarded-proto": "https" } });
  assert.equal(siteOrigin(req, { APP_URL: "https://heal-talk.onrender.com/" }), "https://heal-talk.onrender.com");
  assert.equal(siteOrigin(req, {}), "https://heal.example");
  assert.equal(redirectUri("https://a.test"), "https://a.test/api/auth/google/callback");
});
