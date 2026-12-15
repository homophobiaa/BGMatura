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

const nextConfig: NextConfig = {
  poweredByHeader: false,
  headers() {
    return Promise.resolve([
      { source: "/:path*", headers: securityHeaders },
      { source: "/admin/:path*", headers: [
        { key: "Cache-Control", value: "private, no-store" },
        { key: "X-Robots-Tag", value: "noindex, nofollow" },
      ] },
    ]);
  },
};

export default nextConfig;
