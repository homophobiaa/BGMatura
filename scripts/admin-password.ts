import { PrismaPg } from "@prisma/adapter-pg";

import { PrismaClient } from "../src/generated/prisma/client.ts";
import { AdminPasswordError, generateAdminPassword, revokeAdminPassword, setAdminPassword } from "../src/features/admin/password-accounts.ts";

/**
 * Gives an allowlisted administrator a password, or takes it away. This is the only way a password account is
 * created: the site has no sign-up. Uses DATABASE_URL and ADMIN_EMAILS from the environment (locally, from
 * `.env.local`).
 *
 * Usage: npm run admin:password -- editor@example.com            (new random password, printed once)
 *        npm run admin:password -- editor@example.com --revoke   (remove the password, end their sessions)
 * Setting a password also ends every existing session of that administrator.
 */
async function run(): Promise<void> {
  const options = process.argv.slice(2);
  const revoke = options.includes("--revoke");
  const unknown = options.filter((option) => option.startsWith("--") && option !== "--revoke");
  const emails = options.filter((option) => !option.startsWith("--"));
  if (unknown.length > 0 || emails.length !== 1) {
    throw new AdminPasswordError("Usage: npm run admin:password -- <email> [--revoke]");
  }
  const [email] = emails;
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new AdminPasswordError("DATABASE_URL is required.");
  const adminEmails = (process.env.ADMIN_EMAILS ?? "").split(",").map((entry) => entry.trim()).filter(Boolean);

  const database = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });
  try {
    if (revoke) {
      const result = await revokeAdminPassword(database, email ?? "");
      console.log(result.removed ? `Password removed; ${result.endedSessions} session(s) ended.` : "That account has no password.");
      return;
    }
    const password = generateAdminPassword();
    const result = await setAdminPassword(database, { email: email ?? "", password, adminEmails });
    console.log(`Password set for ${email}. ${result.endedSessions} earlier session(s) ended.`);
    console.log(`Password (shown once, store it in a password manager): ${password}`);
  } finally {
    await database.$disconnect();
  }
}

run().catch((error: unknown) => {
  console.error(error instanceof AdminPasswordError ? error.message : "Setting the administrator password failed.");
  process.exitCode = 1;
});
