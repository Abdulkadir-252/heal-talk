import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth.ts";
import { CRISIS_MESSAGE, detectCrisis } from "@/lib/crisis.ts";
import { prisma } from "@/lib/db.ts";
import { emitTo } from "@/lib/emit.ts";
import { HttpError, parseBody, route } from "@/lib/http.ts";
import { messageLimiter } from "@/lib/limits.ts";
import { messageSchema } from "@/lib/validation.ts";

async function loadConversation(id: string, userId: string) {
  const conv = await prisma.conversation.findUnique({ where: { id } });
  if (!conv || (conv.patientId !== userId && conv.psychologistId !== userId)) throw new HttpError(404, "Conversation not found.");
  return conv;
}

export const GET = route(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const me = await requireUser();
  const { id } = await ctx.params;
  await loadConversation(id, me.id);
  const before = new URL(req.url).searchParams.get("before");
  const messages = await prisma.message.findMany({
    where: { conversationId: id, ...(before ? { createdAt: { lt: new Date(before) } } : {}) },
    orderBy: { createdAt: "desc" },
    take: 50,
  });
  // Opening a thread marks the other person's messages as read.
  const marked = await prisma.message.updateMany({ where: { conversationId: id, senderId: { not: me.id }, readAt: null }, data: { readAt: new Date() } });
  if (marked.count) emitTo(`conv:${id}`, "conversation:read", { conversationId: id, readerId: me.id });
  return NextResponse.json({ messages: messages.reverse() });
});

export const POST = route(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const me = await requireUser();
  const { id } = await ctx.params;
  const conv = await loadConversation(id, me.id);
  if (!messageLimiter(me.id).ok) throw new HttpError(429, "You're sending messages very fast. Wait a moment.");
  const { body } = await parseBody(req, messageSchema);
  const [message] = await prisma.$transaction([
    prisma.message.create({ data: { conversationId: id, senderId: me.id, body } }),
    prisma.conversation.update({ where: { id }, data: { lastMessageAt: new Date() } }),
  ]);
  emitTo(`conv:${id}`, "message:new", message);
  const otherId = conv.patientId === me.id ? conv.psychologistId : conv.patientId;
  emitTo(`user:${otherId}`, "inbox:new", { conversationId: id });
  const crisis = me.id === conv.patientId && detectCrisis(body);
  return NextResponse.json({ message, crisis: crisis ? CRISIS_MESSAGE : null }, { status: 201 });
});
