"use client";

import { BookOpen, GraduationCap, ListChecks, SpellCheck, Timer } from "lucide-react";
import Link from "next/link";

import { cn } from "@/lib/utils";

const sections = [
  { href: "/uchi", label: "Учи", Icon: GraduationCap },
  { href: "/literatura", label: "Литература", Icon: BookOpen },
  { href: "/balgarski-ezik", label: "Език", Icon: SpellCheck },
  { href: "/testove", label: "Тестове", Icon: ListChecks },
  { href: "/matura", label: "Матура", Icon: Timer },
];

/**
 * The main sections within thumb reach, below 1024px, where the header has no room for them (#305). The mark over the
 * current one is the same moving indicator as in the header. Space for the bar: `--bottom-bar` in src/app/site-motion.css.
 */
export function BottomBar({ isCurrent }: { isCurrent: (href: string) => boolean }) {
  return <nav aria-label="Основни раздели" className="bottom-bar lg:hidden">
    {sections.map(({ href, label, Icon }) => {
      const current = isCurrent(href);
      return <Link key={href} href={href} aria-current={current ? "page" : undefined} className={cn("bottom-bar-link", current && "text-primary")}>
        {current && <span aria-hidden="true" className="site-nav-indicator bg-primary" />}
        <Icon aria-hidden="true" className="size-6" strokeWidth={current ? 2.25 : 1.75} />
        {label}
      </Link>;
    })}
  </nav>;
}
