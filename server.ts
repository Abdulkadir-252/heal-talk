// One Node process serves the Next.js app and the Socket.io server (chat, typing, video signalling)
// on the same port, so the browser's session cookie authenticates both.
import { createServer } from "node:http";
import next from "next";
import { Server } from "socket.io";
import { prisma } from "./lib/db.ts";
import { setIo } from "./lib/emit.ts";
import { attachRealtime } from "./lib/realtime.ts";

const dev = process.env.NODE_ENV !== "production";
const port = Number(process.env.PORT ?? 3000);
const app = next({ dev, hostname: "0.0.0.0", port });
const handle = app.getRequestHandler();

await app.prepare();

const httpServer = createServer((req, res) => {
  if (req.url === "/healthz") {
    res.writeHead(200, { "content-type": "text/plain" }).end("ok");
    return;
  }
  handle(req, res);
});

const io = new Server(httpServer, {
  path: "/socket.io",
  maxHttpBufferSize: 64_000,
  cors: dev ? { origin: true, credentials: true } : undefined,
});
attachRealtime(io, prisma);
setIo(io);

if (process.env.DISABLE_RATE_LIMITS === "1") console.warn("Rate limits are OFF (DISABLE_RATE_LIMITS=1). Use this only for tests.");

httpServer.listen(port, () => console.log(`Heal Talk ready on http://localhost:${port}`));

const shutdown = () => {
  io.close();
  httpServer.close(() => prisma.$disconnect().finally(() => process.exit(0)));
};
process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);
