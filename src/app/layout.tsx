import type { Metadata } from "next";
import { Inter, Literata } from "next/font/google";
import type { ReactNode } from "react";

import { PageTransition } from "@/components/page-transition";
import { PointerEffects } from "@/components/pointer-effects";
import { SiteFooter } from "@/components/site-footer";
import { SiteNavigation } from "@/components/site-navigation";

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

export const metadata: Metadata = {
  title: "BG Matura — подготовка за ДЗИ по БЕЛ",
  description:
    "Платформа в разработка за подготовка по български език и литература.",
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
