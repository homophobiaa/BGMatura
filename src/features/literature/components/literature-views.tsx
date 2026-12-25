import Link from "next/link";

/** Four ways into the same published literature. The author views share /avtori. */
const views = {
  works: { href: "/literatura", label: "Произведения" },
  authors: { href: "/avtori", label: "Автори" },
  map: { href: "/avtori?izgled=karta", label: "Карта на произведенията" },
  timeline: { href: "/avtori?izgled=hronologiya", label: "Хронология" },
} as const;

export type LiteratureView = keyof typeof views;

export function LiteratureViews({ current }: { current: LiteratureView }) {
  return <nav aria-label="Изглед" className="literature-views">
    <ul>{Object.entries(views).map(([view, { href, label }]) => <li key={view}>
      <Link href={href} aria-current={view === current ? "page" : undefined}><span>{label}</span></Link>
    </li>)}</ul>
  </nav>;
}
