import { loadEnvConfig } from "@next/env";
import { defineConfig } from "prisma/config";

import { resolveSessionDatabaseUrl } from "./scripts/database-target.ts";

loadEnvConfig(process.cwd(), process.env.NODE_ENV !== "production");

// Migrations use the direct connection (DIRECT_URL) when it belongs to DATABASE_URL's database: a transaction
// pooler cannot keep the session lock prisma migrate takes. See resolveSessionDatabaseUrl for why the pairing
// check matters.
const databaseUrl = resolveSessionDatabaseUrl(process.env);

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations" },
  // Client generation is allowed without credentials. Database commands still
  // require an explicitly configured URL; there is no production fallback.
  ...(databaseUrl ? { datasource: { url: databaseUrl } } : {}),
});
