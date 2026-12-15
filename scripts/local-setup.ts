import { randomBytes } from "node:crypto";
import { existsSync } from "node:fs";
import { appendFile, mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { PrismaPg } from "@prisma/adapter-pg";

import { PrismaClient } from "../src/generated/prisma/client.ts";
import { credentialProviderId, generateAdminPassword, setAdminPassword } from "../src/features/admin/password-accounts.ts";
import { getLocalDatabaseSettings, repositoryRoot } from "./local-database.ts";

/**
 * Fill the local-only settings `.env.local` needs for a complete local site, and give the local editor a password.
 * - The site origin: exams and practice refuse to run without a trusted origin in a production build.
 * - Auth settings and `ADMIN_EMAILS` with one local editor address.
 * Only missing names are added and existing values are never changed, except two obsolete kinds of line that are
 * removed: the old Google placeholders (they made a Google button that could never work; add real credentials
 * for Google sign-in, #203) and the retired local-editor shortcut flags.
 * The editor's password is written to `.local/editor-sign-in.txt` (gitignored) the first time only.
 */
const environmentPath = join(repositoryRoot, ".env.local");
const credentialsPath = join(repositoryRoot, ".local", "editor-sign-in.txt");
const origin = "http://localhost:3000";
const editorEmail = "editor@bgmatura.local";

const localValues: Record<string, string> = {
  SITE_URL: origin,
  BETTER_AUTH_URL: origin,
  BETTER_AUTH_SECRET: randomBytes(32).toString("base64url"),
  ADMIN_EMAILS: editorEmail,
};

function isObsoleteLine(line: string): boolean {
  const [name, value] = line.split("=", 2).map((part) => part.trim());
  if (name === "LOCAL_EDITOR_SIGN_IN" || name === "LOCAL_EDITOR_EMAIL") return true;
  return (name === "GOOGLE_CLIENT_ID" || name === "GOOGLE_CLIENT_SECRET") && value === "local-development-placeholder";
}

async function updateEnvironmentFile(): Promise<string[]> {
  const original = await readFile(environmentPath, "utf8");
  const kept = original.split(/\r?\n/).filter((line) => !isObsoleteLine(line));
  if (kept.length !== original.split(/\r?\n/).length) {
    await writeFile(environmentPath, kept.join("\n"));
    console.log("Removed obsolete Google placeholders and local-editor flags from .env.local.");
  }
  const current = kept.join("\n");
  const present = new Set(kept.map((line) => line.split("=")[0]?.trim()).filter(Boolean));
  const missing = Object.entries(localValues).filter(([name]) => !present.has(name));
  if (missing.length > 0) {
    const lines = missing.map(([name, value]) => `${name}=${value}`).join("\n");
    await appendFile(environmentPath, `${current.endsWith("\n") || current === "" ? "" : "\n"}# Added by npm run setup:local (local only)\n${lines}\n`);
    console.log(`Added to .env.local: ${missing.map(([name]) => name).join(", ")}.`);
  }
  const adminLine = (await readFile(environmentPath, "utf8")).split(/\r?\n/).find((line) => line.startsWith("ADMIN_EMAILS="));
  return (adminLine?.slice("ADMIN_EMAILS=".length) ?? "").split(",").map((email) => email.trim()).filter(Boolean);
}

async function ensureEditorPassword(adminEmails: string[]): Promise<void> {
  if (!adminEmails.includes(editorEmail)) {
    console.log(`ADMIN_EMAILS does not include ${editorEmail}; use npm run admin:password -- <your email> instead.`);
    return;
  }
  const { connectionString } = await getLocalDatabaseSettings("development");
  const database = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });
  try {
    const existing = await database.account.findFirst({ where: { providerId: credentialProviderId, user: { email: editorEmail } }, select: { id: true } });
    if (existing) {
      console.log(`The local editor already has a password (see ${credentialsPath}; reset it with npm run admin:password -- ${editorEmail}).`);
      return;
    }
    const password = generateAdminPassword();
    await setAdminPassword(database, { email: editorEmail, password, adminEmails });
    await mkdir(join(repositoryRoot, ".local"), { recursive: true });
    await writeFile(credentialsPath, `Local development only. Sign in at ${origin}/admin/sign-in\nEmail: ${editorEmail}\nPassword: ${password}\n`, { mode: 0o600 });
    console.log(`Local editor password created and saved to ${credentialsPath}.`);
  } finally {
    await database.$disconnect();
  }
}

async function main() {
  if (!existsSync(environmentPath)) {
    throw new Error("No .env.local yet. Run `npm run db:start` first; it creates the file with the database URL.");
  }
  const adminEmails = await updateEnvironmentFile();
  await ensureEditorPassword(adminEmails);
  console.log(`Run \`npm run dev\` and sign in at ${origin}/admin/sign-in.`);
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
