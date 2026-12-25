import { ArrowUp } from "lucide-react";
import Link from "next/link";

import { brandName } from "@/lib/brand";

import { BrandMark } from "./brand-mark";

/** Below 1024px the bottom bar already has the study and practice links, so the footer keeps only the rest. */
const groups = [
  {
    id: "footer-learn",
    inBottomBar: true,
    title: "Учи",
    links: [
      { href: "/uchi", label: "Всички материали" },
      { href: "/literatura", label: "Литература" },
      { href: "/balgarski-ezik", label: "Български език" },
    ],
  },
  {
    id: "footer-practice",
    inBottomBar: true,
    title: "Упражнявай",
    links: [
      { href: "/testove", label: "Тестове" },
      { href: "/matura", label: "Пробна матура" },
    ],
  },
  {
    id: "footer-project",
    inBottomBar: false,
    title: "Проектът",
    links: [
      { href: "/za-proekta", label: "За проекта" },
      { href: "/poveritelnost", label: "Поверителност" },
      { href: "/admin/sign-in", label: "Вход за редактори" },
    ],
  },
];

/** Underlined at rest (DESIGN.md section 7); hover thickens the line. */
const footerLink =
  "inline-flex min-h-11 items-center text-on-deep underline decoration-1 underline-offset-4 " +
  "transition-[text-decoration-thickness] duration-(--duration-fast) ease-standard hover:decoration-2 motion-reduce:transition-none";

export function SiteFooter() {
  return <footer className="site-footer relative bg-deep text-on-deep">
    <div className="mx-auto grid max-w-[1200px] gap-6 px-4 pb-6 pt-8 lg:grid-cols-[minmax(0,1.4fr)_repeat(3,minmax(0,1fr))] lg:gap-8 lg:pb-8 lg:pt-12">
      <div className="space-y-4">
        <p className="flex items-center gap-3 font-serif text-display-md"><BrandMark className="size-11" />{brandName}</p>
        <p className="max-w-[34ch]">Безплатна подготовка за ДЗИ по български език и литература, без задължителна регистрация.</p>
      </div>
      {groups.map((group) => <nav key={group.id} aria-labelledby={group.id} className={group.inBottomBar ? "hidden space-y-2 lg:block" : "space-y-2"}>
        <h2 id={group.id} className="font-sans text-label text-on-deep max-lg:sr-only">{group.title}</h2>
        <ul className="max-lg:flex max-lg:flex-wrap max-lg:gap-x-6">
          {group.links.map(({ href, label }) => <li key={href}><Link href={href} className={footerLink}>{label}</Link></li>)}
        </ul>
      </nav>)}
    </div>
    <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-x-6 gap-y-2 border-t border-on-deep/25 px-4 py-4">
      <p className="text-caption">Независим учебен проект. Не е официална платформа на МОН.</p>
      <a href="#main-content" className={`${footerLink} gap-1 max-lg:hidden`}>Нагоре <ArrowUp aria-hidden="true" className="size-4" /></a>
    </div>
  </footer>;
}
