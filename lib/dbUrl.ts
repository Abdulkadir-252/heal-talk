// Neon's default connection string goes through its PgBouncer pooler ("-pooler" in the host).
// Prisma migrations need a direct connection, and this small app doesn't need pooling, so at start-up
// we switch to the direct host. channel_binding is dropped because Prisma's driver doesn't use it;
// sslmode=require still encrypts the connection.
export function directDatabaseUrl(raw: string): string {
  const url = new URL(raw);
  url.hostname = url.hostname.replace("-pooler.", ".");
  url.searchParams.delete("channel_binding");
  url.searchParams.delete("pgbouncer");
  return url.toString();
}
