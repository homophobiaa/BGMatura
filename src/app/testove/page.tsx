import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";

import { AmbientMotionToggle } from "@/components/ambient-motion-toggle";
import { BackToTop } from "@/components/back-to-top";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { EmptyState } from "@/components/empty-state";
import { FocusHeadingOnNavigation } from "@/features/learning/components/focus-heading-on-navigation";
import { PracticeChooser } from "@/features/practice/components/practice-chooser";
import { readPracticeCatalog } from "@/features/practice/server/practice-topics";

export const metadata: Metadata = {
  title: "Тестове по теми",
  description: "Избери теми или произведения и отговаряй с обяснение след всеки въпрос. Без регистрация.",
  alternates: { canonical: "/testove" },
};

const headingId = "practice-title";

export default async function PracticeTopicsPage() {
  await connection();
  const catalog = await readPracticeCatalog();
  return <div className="space-y-8 md:space-y-12">
    <header className="space-y-3">
      <div className="flex items-center justify-between">
        <Breadcrumbs items={[{ label: "Учи", href: "/uchi" }, { label: "Тестове" }]} />
        {/* The pictures of the chosen themes move. */}
        {catalog.topics.length > 0 && <AmbientMotionToggle />}
      </div>
      <h1 id={headingId} tabIndex={-1} className="text-display-xl">Какво ще упражниш?</h1>
      <p className="max-w-reading text-body-lg">Докосни една или повече теми. След всеки отговор виждаш дали е верен и защо. Не е нужна регистрация.</p>
      <FocusHeadingOnNavigation headingId={headingId} />
    </header>
    <BackToTop headingId={headingId} />
    {catalog.topics.length === 0
      ? <EmptyState illustration="checklist"
        actions={<Link href="/uchi" className="inline-flex min-h-11 items-center text-primary underline underline-offset-4">Към учебните материали</Link>}>
        Все още няма публикувани тестове. Можеш да започнеш с учебните материали.
      </EmptyState>
      : <PracticeChooser catalog={catalog} />}
  </div>;
}
