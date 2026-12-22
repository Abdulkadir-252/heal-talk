import { NextResponse } from "next/server";
import { destroySession } from "@/lib/auth.ts";
import { route } from "@/lib/http.ts";

export const POST = route(async () => {
  await destroySession();
  return NextResponse.json({ ok: true });
});
