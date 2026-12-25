import type { Metadata, Viewport } from "next";
import { Alegreya, Shantell_Sans, Sofia_Sans } from "next/font/google";
import type { ReactNode } from "react";

import { PageTransition } from "@/components/page-transition";
import { PointerEffects } from "@/components/pointer-effects";
import { SiteFooter } from "@/components/site-footer";
import { SiteNavigation } from "@/components/site-navigation";

import { brandDescription, brandName, brandTagline } from "@/lib/brand";
import { getSiteOrigin } from "@/server/site-origin";

import "./globals.css";

const alegreya = Alegreya({ subsets: ["latin", "cyrillic"], display: "swap", variable: "--font-alegreya" });
const sofiaSans = Sofia_Sans({ subsets: ["latin", "cyrillic"], display: "swap", variable: "--font-sofia" });
// Handwriting appears in a few words only, so it never competes with the reading fonts for the first load.
const shantellSans = Shantell_Sans({ subsets: ["latin", "cyrillic"], weight: "600", display: "swap", preload: false, variable: "--font-shantell" });

const homeTitle = `${brandName} — ${brandTagline}`;
const siteOrigin = getSiteOrigin();

export const metadata: Metadata = {
  // Pages give only their own title; the name is added here.
  title: { default: homeTitle, template: `%s — ${brandName}` },
  description: brandDescription,
  applicationName: brandName,
  appleWebApp: { title: brandName, statusBarStyle: "default" },
  openGraph: { type: "website", locale: "bg_BG", siteName: brandName },
  twitter: { card: "summary_large_image" },
  // Share images need full addresses. Without SITE_URL (local work) Next.js falls back to localhost.
  ...(siteOrigin ? { metadataBase: siteOrigin } : {}),
};

// The page reaches the edges of a phone with a rounded screen; bars keep clear of them with `env(safe-area-inset-*)`.
export const viewport: Viewport = { viewportFit: "cover", themeColor: "#fffdf9" };

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="bg" className={`${alegreya.variable} ${sofiaSans.variable} ${shantellSans.variable}`}>
      <body className="flex min-h-screen flex-col">
        <SiteNavigation />
        <main id="main-content" tabIndex={-1} className="page-frame w-full flex-1 overflow-x-clip pb-16 pt-6 md:pb-24 md:pt-10"><PageTransition>{children}</PageTransition></main>
        <SiteFooter />
        <PointerEffects />
      </body>
    </html>
  );
}
