import type { NextConfig } from "next";

/**
 * Applied to every response. No Content-Security-Policy yet: Next.js inline bootstrap scripts need nonces, which
 * would make every page dynamic; that is a separate decision (see documentation/SECURITY.md).
 */
const securityHeaders = [
  // The site is never meant to be framed, which also rules out clickjacking the exam and admin forms.
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  // Attempt and result URLs contain ids; do not hand full URLs to other sites.
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
  // Ignored by browsers over plain HTTP, so it only takes effect on the HTTPS deployment.
  { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
];

/**
 * Search engines may list the site only when SITE_INDEXING is "allowed", so a preview or a site whose content is still
 * being reviewed stays out of search unless someone decides otherwise. Read when the site is built.
 */
const indexingHeaders = process.env.SITE_INDEXING === "allowed" ? [] : [{ key: "X-Robots-Tag", value: "noindex, nofollow" }];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  headers() {
    return Promise.resolve([
      { source: "/:path*", headers: [...securityHeaders, ...indexingHeaders] },
      // The pictures of the works change only with a release; a day in the cache saves a request per card.
      { source: "/scenes/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" }] },
      { source: "/admin/:path*", headers: [
        { key: "Cache-Control", value: "private, no-store" },
        { key: "X-Robots-Tag", value: "noindex, nofollow" },
      ] },
    ]);
  },
};

export default nextConfig;
