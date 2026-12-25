import type { MetadataRoute } from "next";

import { getSiteOrigin } from "@/server/site-origin";

/**
 * Asks crawlers to skip private areas. This is advice, not protection: those routes enforce their own
 * access checks and also send `noindex`.
 */
// Practice sessions live under /testove/uprazhnenie/{attempt}; the catalog /testove itself is public.
const privatePathPrefixes = ["/admin", "/api/", "/matura/opit/", "/rezultati/", "/istoriya", "/profil", "/vhod", "/registraciya"] as const;

export default function robots(): MetadataRoute.Robots {
  const origin = getSiteOrigin();
  return {
    rules: { userAgent: "*", allow: "/", disallow: [...privatePathPrefixes, "/testove/*/"] },
    ...(origin ? { sitemap: new URL("/sitemap.xml", origin).toString() } : {}),
  };
}
