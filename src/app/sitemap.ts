import type { MetadataRoute } from "next";
import { connection } from "next/server";

import { listIndexablePaths } from "@/features/seo/server/indexable-pages";
import { getSiteOrigin } from "@/server/site-origin";

/**
 * Read per request, so publishing or unpublishing shows up at once. Without SITE_URL there is no
 * canonical origin to put in absolute URLs, so the sitemap is empty rather than guessing a host.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await connection();
  const origin = getSiteOrigin();
  if (!origin) return [];
  const paths = await listIndexablePaths();
  return paths.map((path) => ({ url: new URL(path, origin).toString() }));
}
