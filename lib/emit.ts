import type { Server } from "socket.io";

// server.ts puts the Socket.io server here so API routes (same process) can push live updates.
const g = globalThis as unknown as { __healtalkIo?: Server };

export function setIo(io: Server): void {
  g.__healtalkIo = io;
}

export function emitTo(room: string, event: string, payload: unknown): void {
  g.__healtalkIo?.to(room).emit(event, payload);
}
