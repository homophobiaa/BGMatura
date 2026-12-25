import type { MetadataRoute } from "next";

import { brandDescription, brandName, brandTagline } from "@/lib/brand";

/**
 * Lets a phone put the site on its home screen, where it opens in a window of its own. It is the same website: it needs
 * the internet, and nothing is stored for offline use.
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: `${brandName} — ${brandTagline}`,
    short_name: brandName,
    description: brandDescription,
    lang: "bg",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#fffdf9",
    theme_color: "#fffdf9",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Тестове по теми", url: "/testove" },
      { name: "Пробна матура", url: "/matura" },
    ],
  };
}
