// Neon's default connection string goes through its PgBouncer pooler ("-pooler" in the host).
// Prisma migrations need a direct connection, and this small app doesn't need pooling, so at start-up
// we switch to the direct host. channel_binding is dropped because Prisma's driver doesn't use it;
// sslmode=require still encrypts the connection.

// Pasted values often carry extras copied from a snippet: a `DATABASE_URL=` prefix, quotes,
// or a `psql '...'` wrapper. Pull out the postgres:// URL if it is in there anywhere.
export function extractPostgresUrl(raw: string): string | null {
  const match = raw.match(/postgres(?:ql)?:\/\/[^\s'"`]+/);
  return match ? match[0] : null;
}

// Describes a value without revealing it, for start-up logs.
export function describeValue(raw: string): string {
  const v = raw.trim();
  return `length ${v.length}, starts with "${v.slice(0, 10).replace(/[^a-zA-Z0-9:/=_ '"-]/g, "?")}"`;
}

export function directDatabaseUrl(raw: string): string {
  const found = extractPostgresUrl(raw);
  if (!found) {
    throw new Error(
      `DATABASE_URL is not a Postgres connection string (${describeValue(raw)}). ` +
        "It must contain a link that starts with postgresql:// " +
        "(in Neon: Connect, then choose 'Connection string', not 'psql').",
    );
  }
  const url = new URL(found);
  url.hostname = url.hostname.replace("-pooler.", ".");
  url.searchParams.delete("channel_binding");
  url.searchParams.delete("pgbouncer");
  return url.toString();
}
