// Local PostgreSQL for development and tests, with nothing to install: PGlite is Postgres compiled to
// WebAssembly, and pglite-socket lets Prisma talk to it over the normal Postgres protocol.
// Usage: node scripts/local-db.ts        (data kept in .pgdata/)
//        node scripts/local-db.ts --memory
import { PGlite } from "@electric-sql/pglite";
import { PGLiteSocketServer } from "@electric-sql/pglite-socket";

const port = Number(process.env.LOCAL_DB_PORT ?? 5433);
const db = await PGlite.create(process.argv.includes("--memory") ? undefined : "./.pgdata");
const server = new PGLiteSocketServer({ db, port, host: "127.0.0.1", maxConnections: 10 });
await server.start();
console.log(`Local Postgres ready on 127.0.0.1:${port}`);
console.log(`DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:${port}/postgres?sslmode=disable&connection_limit=1&pgbouncer=true`);

const shutdown = async () => {
  await server.stop();
  await db.close();
  process.exit(0);
};
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
