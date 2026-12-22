// Neon's default connection string goes through its PgBouncer pooler ("-pooler" in the host).
// Prisma migrations need a direct connection, and this small app doesn't need pooling, so at start-up
// we switch to the direct host. channel_binding is dropped because Prisma's driver doesn't use it;
// sslmode=require still encrypts the connection.
export function directDatabaseUrl(raw: string): string {
  const value = raw.trim();
  if (!/^postgres(ql)?:\/\//.test(value)) {
    throw new Error(
      "DATABASE_URL must be a Postgres connection string that starts with postgresql:// " +
        "(in Neon: Connect, then choose 'Connection string', not 'psql').",
    );
  }
  const url = new URL(value);
  url.hostname = url.hostname.replace("-pooler.", ".");
  url.searchParams.delete("channel_binding");
  url.searchParams.delete("pgbouncer");
  return url.toString();
}
