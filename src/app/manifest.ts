import type { MetadataRoute } from "next";

import { brandDescription, brandName, brandTagline } from "@/lib/brand";

/** Name, colours and icon for a phone's home screen. The site stays an ordinary website: no offline mode. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: `${brandName} — ${brandTagline}`,
    short_name: brandName,
    description: brandDescription,
    lang: "bg",
    start_url: "/",
    display: "browser",
    background_color: "#fffdf9",
    theme_color: "#123b3b",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
