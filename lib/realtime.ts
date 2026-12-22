// Live features over Socket.io: chat updates, typing indicators, and WebRTC signalling for video sessions.
// Every socket is authenticated with the same session cookie as the website.
import type { Server, Socket } from "socket.io";
import type { PrismaClient } from "@prisma/client";
import { canJoinSession } from "./appointments.ts";
import { signInProblem } from "./access.ts";
import { readCookie, SESSION_COOKIE, verifySession } from "./session.ts";

type Ack = (res: { ok: boolean; error?: string; initiator?: boolean }) => void;
const MAX_SIGNAL_BYTES = 20_000;

export function attachRealtime(io: Server, prisma: PrismaClient): void {
  io.use(async (socket, next) => {
    const userId = await verifySession(readCookie(socket.handshake.headers.cookie, SESSION_COOKIE));
    const user = userId ? await prisma.user.findUnique({ where: { id: userId }, select: {
      id: true, name: true, email: true, role: true, status: true, psychologist: { select: { verification: true } },
    } }) : null;
    if (!user || signInProblem(user)) return next(new Error("unauthorized"));
    socket.data.user = { id: user.id, name: user.name };
    next();
  });

  io.on("connection", (socket: Socket) => {
    const me = socket.data.user as { id: string; name: string };
    socket.join(`user:${me.id}`);

    socket.on("conversation:join", async (conversationId: unknown, ack?: Ack) => {
      if (typeof conversationId !== "string") return ack?.({ ok: false, error: "bad request" });
      const conv = await prisma.conversation.findUnique({ where: { id: conversationId }, select: { patientId: true, psychologistId: true } });
      if (!conv || (conv.patientId !== me.id && conv.psychologistId !== me.id)) return ack?.({ ok: false, error: "not allowed" });
      socket.join(`conv:${conversationId}`);
      ack?.({ ok: true });
    });

    socket.on("conversation:typing", (conversationId: unknown) => {
      if (typeof conversationId === "string" && socket.rooms.has(`conv:${conversationId}`)) {
        socket.to(`conv:${conversationId}`).emit("conversation:typing", { conversationId, userId: me.id, name: me.name });
      }
    });

    socket.on("session:join", async (appointmentId: unknown, ack?: Ack) => {
      if (typeof appointmentId !== "string") return ack?.({ ok: false, error: "bad request" });
      const appt = await prisma.appointment.findUnique({ where: { id: appointmentId } });
      if (!appt) return ack?.({ ok: false, error: "Session not found." });
      const allowed = canJoinSession(appt, me.id, new Date());
      if (!allowed.ok) return ack?.({ ok: false, error: allowed.reason });
      const room = `session:${appointmentId}`;
      const others = [...(io.sockets.adapter.rooms.get(room) ?? [])].filter((id) => id !== socket.id);
      if (others.length >= 1) {
        const otherUsers = others.map((id) => (io.sockets.sockets.get(id)?.data.user as { id: string } | undefined)?.id);
        if (otherUsers.includes(me.id)) return ack?.({ ok: false, error: "You're already in this session in another tab." });
        if (others.length >= 2) return ack?.({ ok: false, error: "This session already has two people." });
      }
      socket.join(room);
      socket.to(room).emit("session:peer-joined", { name: me.name });
      // The person who arrives second starts the WebRTC offer.
      ack?.({ ok: true, initiator: others.length === 1 });
    });

    socket.on("session:signal", (msg: unknown) => {
      const m = msg as { appointmentId?: unknown; data?: unknown };
      if (typeof m?.appointmentId !== "string") return;
      const room = `session:${m.appointmentId}`;
      if (!socket.rooms.has(room)) return;
      if (JSON.stringify(m.data ?? null).length > MAX_SIGNAL_BYTES) return;
      socket.to(room).emit("session:signal", m.data);
    });

    const leaveSessions = () => {
      for (const room of socket.rooms) {
        if (room.startsWith("session:")) {
          socket.to(room).emit("session:peer-left", { name: me.name });
          socket.leave(room);
        }
      }
    };
    socket.on("session:leave", leaveSessions);
    socket.on("disconnecting", leaveSessions);
  });
}
