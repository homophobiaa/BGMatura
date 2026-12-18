/** Tests must never use DATABASE_URL or accept a remote/production target. */
export function assertTestDatabaseUrl(value: string): string {
  if (!URL.canParse(value)) {
    throw new Error("A dedicated local TEST_DATABASE_URL is required.");
  }

  const target = new URL(value);
  const isTestTarget =
    ["postgresql:", "postgres:"].includes(target.protocol) &&
    ["127.0.0.1", "localhost"].includes(target.hostname) &&
    target.port === "55433" &&
    target.username === "bgmatura_test" &&
    target.pathname === "/bgmatura_test" &&
    target.search === "" &&
    target.hash === "";

  if (!isTestTarget) {
    throw new Error(
      "Tests require bgmatura_test as user and database on loopback port 55433, without URL options.",
    );
  }

  return value;
}

const LOOPBACK_HOSTS = new Set(["127.0.0.1", "localhost", "[::1]"]);
const ENCRYPTED_SSL_MODES = new Set(["require", "verify-ca", "verify-full"]);

/** Where a connection URL points, without its credentials: safe to print. */
export interface DatabaseTarget {
  kind: "local" | "shared";
  host: string;
  database: string;
}

function parsePostgresUrl(value: string, name: string): URL {
  if (!URL.canParse(value)) throw new Error(`${name} is not a valid PostgreSQL URL.`);
  const url = new URL(value);
  if (!["postgresql:", "postgres:"].includes(url.protocol) || url.hostname === "" || url.pathname.length < 2) {
    throw new Error(`${name} must be a postgresql:// URL with a host and a database name.`);
  }
  return url;
}

/** Local means this computer (loopback); everything else is treated as shared, including production. */
export function describeDatabaseTarget(value: string, name = "The database URL"): DatabaseTarget {
  const url = parsePostgresUrl(value, name);
  return {
    kind: LOOPBACK_HOSTS.has(url.hostname) ? "local" : "shared",
    host: url.port ? `${url.hostname}:${url.port}` : url.hostname,
    database: decodeURIComponent(url.pathname.slice(1)),
  };
}

/**
 * Guards commands that may rewrite or reset data (prisma migrate dev offers a reset on drift). They run only
 * against a database on this computer, never against the shared development database or production.
 */
export function assertLocalDatabaseUrl(value: string, action: string): DatabaseTarget {
  const target = describeDatabaseTarget(value);
  if (target.kind !== "local") {
    throw new Error(
      `Refusing to ${action} on ${target.host}: it only runs against a local database. ` +
        "Switch with npm run db:use -- local, or see documentation/DATABASE.md.",
    );
  }
  return target;
}

/**
 * Checks a shared-database pair: DATABASE_URL (pooled, used by the application) and DIRECT_URL (direct, used for
 * migrations, which need a session that a transaction pooler cannot keep). Returns problems; never echoes values.
 */
export function findSharedDatabaseProblems(pooledValue: string, directValue: string): string[] {
  const problems: string[] = [];
  let pooled: URL;
  let direct: URL;
  try {
    pooled = parsePostgresUrl(pooledValue, "The pooled URL");
    direct = parsePostgresUrl(directValue, "The direct URL");
  } catch (error) {
    return [error instanceof Error ? error.message : "The URLs are invalid."];
  }
  for (const [name, url] of [["pooled", pooled], ["direct", direct]] as const) {
    if (LOOPBACK_HOSTS.has(url.hostname)) problems.push(`The ${name} URL points at this computer, not a shared database.`);
    if (!ENCRYPTED_SSL_MODES.has(url.searchParams.get("sslmode") ?? "")) {
      problems.push(`The ${name} URL must require TLS (sslmode=verify-full or sslmode=require).`);
    }
    if (url.password === "") problems.push(`The ${name} URL has no password.`);
  }
  if (pooled.pathname !== direct.pathname || pooled.username !== direct.username) {
    problems.push("The pooled and direct URLs must use the same database and role.");
  }
  // Neon names its pooler endpoint "<endpoint>-pooler.<region>": catch swapped or identical URLs early.
  if (pooled.hostname.endsWith(".neon.tech") || direct.hostname.endsWith(".neon.tech")) {
    if (!pooled.hostname.includes("-pooler.")) problems.push("The pooled URL must use the Neon -pooler host.");
    if (direct.hostname.includes("-pooler.")) problems.push("The direct URL must not use the Neon -pooler host.");
  }
  return problems;
}

/**
 * The URL for migrations and dumps: DIRECT_URL when it names the same role and database as DATABASE_URL (a pooled
 * shared database and its direct endpoint), else DATABASE_URL. A command that points DATABASE_URL at another
 * database (db:reset and the test runner point it at a local one) is therefore never redirected by a DIRECT_URL
 * that .env.local sets for the shared database.
 */
export function resolveSessionDatabaseUrl(environment: Record<string, string | undefined>): string | undefined {
  const databaseUrl = environment.DATABASE_URL;
  const directUrl = environment.DIRECT_URL;
  if (!databaseUrl || !directUrl || !URL.canParse(databaseUrl) || !URL.canParse(directUrl)) return databaseUrl;
  const pooled = new URL(databaseUrl);
  const direct = new URL(directUrl);
  return pooled.username === direct.username && pooled.pathname === direct.pathname ? directUrl : databaseUrl;
}
