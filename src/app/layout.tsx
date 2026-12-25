import type { Metadata } from "next";
import { Inter, Literata } from "next/font/google";
import type { ReactNode } from "react";

import { PageTransition } from "@/components/page-transition";
import { PointerEffects } from "@/components/pointer-effects";
import { SiteFooter } from "@/components/site-footer";
import { SiteNavigation } from "@/components/site-navigation";

import { brandDescription, brandName, brandTagline } from "@/lib/brand";
import { getSiteOrigin } from "@/server/site-origin";

import "./globals.css";

const inter = Inter({
  subsets: ["latin", "cyrillic"],
  display: "swap",
  variable: "--font-inter",
});

const literata = Literata({
  subsets: ["latin", "cyrillic"],
  display: "swap",
  variable: "--font-literata",
});

const homeTitle = `${brandName} — ${brandTagline}`;
const siteOrigin = getSiteOrigin();

export const metadata: Metadata = {
  // Pages give only their own title; the name is added here.
  title: { default: homeTitle, template: `%s — ${brandName}` },
  description: brandDescription,
  applicationName: brandName,
  openGraph: { type: "website", locale: "bg_BG", siteName: brandName },
  twitter: { card: "summary_large_image" },
  // Share images need full addresses. Without SITE_URL (local work) Next.js falls back to localhost.
  ...(siteOrigin ? { metadataBase: siteOrigin } : {}),
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="bg" className={`${inter.variable} ${literata.variable}`}>
      <body className="flex min-h-screen flex-col">
        <SiteNavigation />
        <main id="main-content" tabIndex={-1} className="mx-auto w-full max-w-[1200px] flex-1 px-4 py-12 md:py-16"><PageTransition>{children}</PageTransition></main>
        <SiteFooter />
        <PointerEffects />
      </body>
    </html>
  );
}
