import { ArrowUp } from "lucide-react";
import Link from "next/link";

import { brandName } from "@/lib/brand";

import { BrandMark } from "./brand-mark";

const groups = [
  {
    id: "footer-learn",
    title: "Учи",
    links: [
      { href: "/uchi", label: "Всички материали" },
      { href: "/literatura", label: "Литература" },
      { href: "/balgarski-ezik", label: "Български език" },
    ],
  },
  {
    id: "footer-practice",
    title: "Упражнявай",
    links: [
      { href: "/testove", label: "Тестове" },
      { href: "/matura", label: "Пробна матура" },
    ],
  },
  {
    id: "footer-project",
    title: "Проектът",
    links: [
      { href: "/za-proekta", label: "За проекта" },
      { href: "/poveritelnost", label: "Поверителност" },
      { href: "/admin/sign-in", label: "Вход за редактори" },
    ],
  },
];

const promises = ["Безплатно", "Без регистрация", "Обяснения към отговорите"] as const;

/**
 * A link whose underline is always there (DESIGN.md section 7) and thickens to coral on hover:
 * a colour change only, so nothing moves.
 */
const footerLink =
  "inline-flex min-h-11 items-center text-primary underline decoration-1 underline-offset-4 " +
  "transition-[text-decoration-color,color] duration-(--duration-fast) ease-standard hover:text-primary-active hover:decoration-coral-decorative hover:decoration-2 motion-reduce:transition-none";

export function SiteFooter() {
  return <footer className="site-footer relative mt-16 overflow-clip border-t border-hairline bg-surface-soft">
    {/* A coral rule fades in along the top edge: decoration only. */}
    <span aria-hidden="true" className="absolute inset-x-0 top-0 h-0.5 bg-linear-to-r from-transparent via-coral-decorative to-transparent" />
    <div className="mx-auto grid max-w-[1200px] grid-cols-2 gap-x-6 gap-y-8 px-4 pb-8 pt-12 md:grid-cols-[minmax(0,1.4fr)_repeat(3,minmax(0,1fr))] md:gap-8">
      <div className="col-span-2 space-y-4 md:col-span-1">
        <p className="flex items-center gap-3 font-serif text-display-md text-ink"><BrandMark className="size-11" />{brandName}</p>
        <p className="max-w-[34ch]">Безплатна подготовка за ДЗИ по български език и литература, без задължителна регистрация.</p>
        <ul aria-label={`${brandName} накратко`} className="flex flex-wrap gap-2">
          {promises.map((promise) => <li key={promise} className="rounded-pill border border-hairline bg-canvas px-3 py-1 text-label text-ink">{promise}</li>)}
        </ul>
      </div>
      {groups.map((group) => <nav key={group.id} aria-labelledby={group.id} className="space-y-2">
        <h2 id={group.id} className="font-sans text-label text-ink">{group.title}</h2>
        <ul>
          {group.links.map(({ href, label }) => <li key={href}><Link href={href} className={footerLink}>{label}</Link></li>)}
        </ul>
      </nav>)}
    </div>
    <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-x-6 gap-y-2 border-t border-hairline px-4 py-4">
      <p className="text-caption text-muted">Независим учебен проект. Не е официална платформа на МОН.</p>
      <a href="#main-content" className={`${footerLink} gap-1`}>Нагоре <ArrowUp aria-hidden="true" className="size-4" /></a>
    </div>
  </footer>;
}
