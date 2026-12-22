import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth.ts";
import { prisma } from "@/lib/db.ts";
import { route } from "@/lib/http.ts";

// The signed-in person's latest notifications and how many are unread.
export const GET = route(async () => {
  const me = await requireUser();
  const [items, unread] = await Promise.all([
    prisma.notification.findMany({ where: { userId: me.id }, orderBy: { createdAt: "desc" }, take: 30 }),
    prisma.notification.count({ where: { userId: me.id, readAt: null } }),
  ]);
  return NextResponse.json({ items, unread });
});

// Marks all of them as read.
export const POST = route(async () => {
  const me = await requireUser();
  await prisma.notification.updateMany({ where: { userId: me.id, readAt: null }, data: { readAt: new Date() } });
  return NextResponse.json({ ok: true });
});
