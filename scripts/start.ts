// Production start: apply migrations, reset the demo data, then run the server.
import { execSync, spawn } from "node:child_process";
import { directDatabaseUrl } from "../lib/dbUrl.ts";

if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is not set");
const env = { ...process.env, DATABASE_URL: directDatabaseUrl(process.env.DATABASE_URL) };
const run = (cmd: string) => execSync(cmd, { stdio: "inherit", env });

run("npx prisma migrate deploy");
run("node prisma/seed.ts");
const server = spawn(process.execPath, ["server.ts"], { stdio: "inherit", env });
for (const sig of ["SIGTERM", "SIGINT"] as const) process.on(sig, () => server.kill(sig));
server.on("exit", (code) => process.exit(code ?? 0));
