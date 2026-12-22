"use client";
import { io, type Socket } from "socket.io-client";

let socket: Socket | null = null;

/** One shared connection per browser tab, authenticated by the session cookie. */
export function getSocket(): Socket {
  if (!socket) socket = io({ path: "/socket.io", withCredentials: true, transports: ["websocket", "polling"] });
  return socket;
}
