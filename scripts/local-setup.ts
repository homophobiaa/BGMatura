import { randomBytes } from "node:crypto";
import { existsSync } from "node:fs";
import { appendFile, readFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

/**
 * Fill the local-only settings `.env.local` needs for a complete local site: the site origin (exams and practice
 * refuse to run without a trusted origin in a production build) and local editor sign-in (#228), which opens the
 * admin panel without Google credentials. Only missing names are added; existing values are never changed.
 * The Google values are placeholders: the Google button stays unusable until real credentials replace them (#203).
 */
const repositoryRoot = join(dirname(fileURLToPath(import.meta.url)), "..");
const environmentPath = join(repositoryRoot, ".env.local");
const origin = "http://localhost:3000";
const editorEmail = "editor@bgmatura.local";

const localValues: Record<string, string> = {
  SITE_URL: origin,
  BETTER_AUTH_URL: origin,
  BETTER_AUTH_SECRET: randomBytes(32).toString("base64url"),
  GOOGLE_CLIENT_ID: "local-development-placeholder",
  GOOGLE_CLIENT_SECRET: "local-development-placeholder",
  ADMIN_EMAILS: editorEmail,
  LOCAL_EDITOR_SIGN_IN: "1",
  LOCAL_EDITOR_EMAIL: editorEmail,
};

async function main() {
  if (!existsSync(environmentPath)) {
    throw new Error("No .env.local yet. Run `npm run db:start` first; it creates the file with the database URL.");
  }
  const current = await readFile(environmentPath, "utf8");
  const present = new Set(current.split(/\r?\n/).map((line) => line.split("=")[0]?.trim()).filter(Boolean));
  const missing = Object.entries(localValues).filter(([name]) => !present.has(name));
  if (missing.length === 0) {
    console.log("Local settings are already complete.");
    return;
  }
  const lines = missing.map(([name, value]) => `${name}=${value}`).join("\n");
  await appendFile(environmentPath, `${current.endsWith("\n") || current === "" ? "" : "\n"}# Added by npm run setup:local (local only)\n${lines}\n`);
  console.log(`Added to .env.local: ${missing.map(([name]) => name).join(", ")}.`);
  console.log(`Run \`npm run dev\` and open ${origin}/admin/sign-in to sign in as the local editor.`);
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
