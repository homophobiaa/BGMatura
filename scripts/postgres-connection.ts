import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { rootCertificates } from "node:tls";

/**
 * The libpq environment (PGHOST, PGUSER, PGPASSWORD, …) for a postgresql:// URL, so pg_dump and pg_restore get the
 * password through their environment rather than the command line, where process listings could show it.
 */
export function libpqEnvironment(connectionUrl: string): Record<string, string> {
  const url = new URL(connectionUrl);
  if (url.protocol !== "postgresql:" && url.protocol !== "postgres:") throw new Error("Expected a postgresql:// URL.");
  const environment: Record<string, string> = {
    PGHOST: url.hostname,
    PGPORT: url.port || "5432",
    PGUSER: decodeURIComponent(url.username),
    PGPASSWORD: decodeURIComponent(url.password),
    PGDATABASE: decodeURIComponent(url.pathname.replace(/^\//, "")),
  };
  const sslMode = url.searchParams.get("sslmode");
  if (sslMode) environment.PGSSLMODE = sslMode;
  // verify-full checks the server certificate; "system" makes libpq (16+) use the operating system's trusted roots.
  const sslRootCertificate = url.searchParams.get("sslrootcert") ?? (sslMode === "verify-full" ? "system" : null);
  if (sslRootCertificate) environment.PGSSLROOTCERT = sslRootCertificate;
  const channelBinding = url.searchParams.get("channel_binding");
  if (channelBinding) environment.PGCHANNELBINDING = channelBinding;
  return environment;
}

/**
 * PostgreSQL's Windows tools cannot read the operating system's trusted roots, so "system" rejects every certificate.
 * There, Node's own list of trusted roots (the one the application's connections use) is written to `folder` and used
 * instead. The certificate and host name are still checked in full.
 */
export function withReadableRootCertificates(environment: Record<string, string>, folder: string, platform: NodeJS.Platform = process.platform): Record<string, string> {
  if (platform !== "win32" || environment.PGSSLROOTCERT !== "system") return environment;
  const file = join(folder, "trusted-roots.pem");
  writeFileSync(file, rootCertificates.join("\n"));
  return { ...environment, PGSSLROOTCERT: file };
}
