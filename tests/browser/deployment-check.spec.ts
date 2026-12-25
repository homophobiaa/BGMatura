import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { expect, test } from "@playwright/test";

const runFile = promisify(execFile);

/** The check used on the hosted site must pass against the production build, or its failures would mean nothing. */
test("the deployment check passes on a healthy site and fails on a wrong expectation", async ({ baseURL }) => {
  if (!baseURL) throw new Error("Browser test server origin is missing");
  const { stdout } = await runFile(process.execPath, ["scripts/check-deployment.ts", baseURL]);
  expect(stdout).toContain("checks passed.");

  // The test build does not allow indexing, so expecting it has to be reported as a failure.
  const failure = await runFile(process.execPath, ["scripts/check-deployment.ts", baseURL, "--expect-indexing"])
    .then(() => null, (error: { code?: number; stdout?: string }) => error);
  expect(failure?.code).toBe(1);
  expect(failure?.stdout).toContain("FAIL  Search engines may list the site");
});
