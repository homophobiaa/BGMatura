import { randomUUID } from "node:crypto";

/**
 * Checks a deployed site from outside, as a visitor without an account: that it is up and reaches its database, that
 * the settings it needs are there, that administration is closed, and whether search engines may list it.
 *
 *   npm run deploy:check -- https://example.com [--expect-indexing]
 *
 * It only reads: the writes it attempts are ones the site must refuse. It cannot see what a signed-in administrator
 * sees; documentation/HOSTING.md lists the few things to look at by hand.
 */
interface CheckResult { name: string; problem?: string }

const timeoutMs = 20_000;

async function run(): Promise<void> {
  const [address, ...options] = process.argv.slice(2);
  if (!address || !URL.canParse(address) || options.some((option) => option !== "--expect-indexing")) {
    throw new Error("Usage: npm run deploy:check -- <https://site> [--expect-indexing]");
  }
  const { origin, protocol, hostname } = new URL(address);
  const isLocal = ["localhost", "127.0.0.1"].includes(hostname);
  if (protocol !== "https:" && !isLocal) throw new Error("A public site must be checked at its https address.");
  const expectIndexing = options.includes("--expect-indexing");

  const request = (path: string, init: RequestInit = {}) =>
    fetch(new URL(path, origin), { redirect: "manual", signal: AbortSignal.timeout(timeoutMs), ...init });
  const post = (path: string, body: unknown, from = origin) =>
    request(path, { method: "POST", headers: { "Content-Type": "application/json", Origin: from }, body: JSON.stringify(body) });

  /** Each check returns what is wrong, or undefined. */
  const checks: Record<string, () => Promise<string | undefined>> = {
    "The database answers": async () => {
      const { status } = await request("/api/health");
      return status === 200 ? undefined : `/api/health answered ${status}. Check DATABASE_URL and that migrations ran.`;
    },
    "Public pages open": async () => {
      const paths = ["/", "/uchi", "/literatura", "/balgarski-ezik", "/testove", "/matura", "/poveritelnost"];
      const statuses = await Promise.all(paths.map(async (path) => ({ path, status: (await request(path)).status })));
      const failed = statuses.filter(({ status }) => status !== 200);
      return failed.length === 0 ? undefined : failed.map(({ path, status }) => `${path} answered ${status}`).join(", ");
    },
    "A missing page is reported as missing": async () => {
      const { status } = await request(`/${randomUUID()}`);
      return status === 404 ? undefined : `expected 404, got ${status}`;
    },
    "Practice and exams can start (SITE_URL matches this address)": async () => {
      // An empty command is refused as invalid (400) only after the site has accepted the origin.
      const { status } = await post("/api/attempts", {});
      return status === 400 ? undefined : `expected 400, got ${status}. SITE_URL must be exactly ${origin}.`;
    },
    "Another site cannot start attempts": async () => {
      const { status } = await post("/api/attempts", {}, "https://attacker.example");
      return status === 403 ? undefined : `expected 403, got ${status}`;
    },
    "Sign-in is configured": async () => {
      const { status } = await request("/api/account/me");
      return status === 200 ? undefined : `/api/account/me answered ${status}. Check BETTER_AUTH_SECRET, BETTER_AUTH_URL and ADMIN_EMAILS.`;
    },
    "Admin pages send visitors to sign in": async () => {
      const response = await request("/admin/questions", { redirect: "follow" });
      const page = await response.text();
      // A redirect decided while the page streams arrives inside it, not as a status.
      const refused = new URL(response.url).pathname === "/admin/sign-in" || page.includes("/admin/sign-in");
      if (!refused) return "/admin/questions did not lead to the sign-in page";
      return response.headers.get("x-robots-tag")?.includes("noindex") ? undefined : "admin pages do not ask to stay out of search";
    },
    "Admin services refuse visitors": async () => {
      const answers = await Promise.all([
        request("/api/admin/questions"),
        ...["questions", "exams", "passages", "images", "learning/author", "learning/work", "learning/topic", "learning/lesson"]
          .map((path) => post(`/api/admin/${path}`, { operation: "publish", id: randomUUID() })),
      ]);
      const open = answers.filter(({ status }) => status !== 401);
      return open.length === 0 ? undefined : open.map(({ url, status }) => `${new URL(url).pathname} answered ${status}`).join(", ");
    },
    "The data clean-up only answers the scheduler": async () => {
      const { status } = await request("/api/maintenance/retention");
      return status === 401 ? undefined : `expected 401, got ${status}`;
    },
    "Security headers are sent": async () => {
      const { headers } = await request("/");
      const missing = ["x-frame-options", "x-content-type-options", "referrer-policy", "permissions-policy", "strict-transport-security"]
        .filter((name) => !headers.has(name));
      return missing.length === 0 ? undefined : `missing: ${missing.join(", ")}`;
    },
    [expectIndexing ? "Search engines may list the site" : "Search engines are asked to stay away"]: async () => {
      const allowed = !(await request("/")).headers.get("x-robots-tag")?.includes("noindex");
      if (allowed === expectIndexing) return undefined;
      return expectIndexing ? "SITE_INDEXING is not \"allowed\", or the site was not rebuilt after setting it" : "remove SITE_INDEXING and redeploy, or run this with --expect-indexing";
    },
  };

  const results = await Promise.all(Object.entries(checks).map(async ([name, check]): Promise<CheckResult> => {
    try {
      const problem = await check();
      return problem ? { name, problem } : { name };
    } catch (error) {
      return { name, problem: error instanceof Error ? error.message : "The request failed." };
    }
  }));

  for (const { name, problem } of results) console.log(problem ? `FAIL  ${name}: ${problem}` : `ok    ${name}`);
  const failures = results.filter(({ problem }) => problem).length;
  console.log(failures === 0 ? `\n${origin}: all ${results.length} checks passed.` : `\n${origin}: ${failures} of ${results.length} checks failed.`);
  if (failures > 0) process.exitCode = 1;
}

run().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : "The check failed.");
  process.exitCode = 1;
});
