import Link from "next/link";
import { BookOpen, BookOpenText, ClipboardList, FileQuestion, FolderTree, GraduationCap, Plus, UserRound, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { editorialEditPath, learningKindLabels, learningListPath, type EditorialKind } from "@/features/admin/learning-kind-labels";
import type { EditorialOverview } from "@/features/admin/server/overview";

interface KindPresentation {
  readonly plural: string;
  readonly singular: string;
  readonly create: string;
  readonly description: string;
  readonly icon: LucideIcon;
  readonly listPath: string;
  readonly createPath: string;
}

const presentation: Record<EditorialKind, KindPresentation> = {
  author: { ...learningKindLabels.author, icon: UserRound, listPath: learningListPath("author"), createPath: `${learningListPath("author")}/new` },
  work: { ...learningKindLabels.work, icon: BookOpen, listPath: learningListPath("work"), createPath: `${learningListPath("work")}/new` },
  topic: { ...learningKindLabels.topic, icon: FolderTree, listPath: learningListPath("topic"), createPath: `${learningListPath("topic")}/new` },
  lesson: { ...learningKindLabels.lesson, icon: GraduationCap, listPath: learningListPath("lesson"), createPath: `${learningListPath("lesson")}/new` },
  question: {
    plural: "Въпроси", singular: "Въпрос", create: "Нов въпрос", description: "Банка с въпроси за упражнения и пробни матури.",
    icon: FileQuestion, listPath: "/admin/questions", createPath: "/admin/questions/new",
  },
  passage: {
    plural: "Текстове", singular: "Текст", create: "Нов текст", description: "Текстове и таблици, по които се отговаря на въпроси.",
    icon: BookOpenText, listPath: "/admin/passages", createPath: "/admin/passages/new",
  },
  exam: {
    plural: "Пробни матури", singular: "Пробна матура", create: "Нова пробна матура", description: "Подредени въпроси с точки, преглед и публикуване.",
    icon: ClipboardList, listPath: "/admin/exams", createPath: "/admin/exams/new",
  },
};

const updatedFormat = new Intl.DateTimeFormat("bg-BG", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

const cardMotion = "transition-[translate,box-shadow,background-color] duration-[var(--duration-quick)] ease-out motion-safe:hover:-translate-y-0.5 hover:shadow-md";

/** The admin start page: totals by publication state with quick actions, recent edits and anonymous activity. */
export function EditorialDashboard({ overview }: { readonly overview: EditorialOverview }) {
  const totalDrafts = overview.counts.reduce((sum, { draft }) => sum + draft, 0);
  const { practiceStarted, examsStarted, completed } = overview.activity;

  return <div className="learning-reveal space-y-10">
    <header className="space-y-3">
      <h1>Администрация</h1>
      <p className="max-w-reading text-body-lg">
        {totalDrafts === 0
          ? "Всичко е публикувано. Новите записи започват като чернови и се виждат на сайта едва след публикуване."
          : `${totalDrafts} ${totalDrafts === 1 ? "чернова чака" : "чернови чакат"} преглед и публикуване.`}
      </p>
    </header>

    <section aria-labelledby="content-heading" className="space-y-4">
      <h2 id="content-heading" className="text-title">Съдържание</h2>
      <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {overview.counts.map(({ kind, published, draft }) => {
          const { plural, create, description, icon: Icon, listPath, createPath } = presentation[kind];
          return <li key={kind} className={cn("relative flex flex-col gap-4 rounded-lg border border-hairline bg-surface-card p-5", cardMotion)}>
            <div className="flex items-start justify-between gap-3">
              <span className="grid size-11 place-items-center rounded-md bg-surface-soft text-primary"><Icon aria-hidden="true" className="size-5" /></span>
              {draft > 0 ? <span className="rounded-full bg-surface-strong px-2.5 py-1 text-caption text-ink">{draft} {draft === 1 ? "чернова" : "чернови"}</span> : null}
            </div>
            <div className="space-y-1">
              <h3 className="text-title">
                {/* The whole card opens the list; the create link below sits above this overlay. */}
                <Link href={listPath} className="after:absolute after:inset-0 after:rounded-lg focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-primary">{plural}</Link>
              </h3>
              <p className="text-caption text-muted">{description}</p>
            </div>
            <p className="mt-auto flex items-baseline gap-2">
              <span className="font-serif text-display-md tabular-nums text-ink">{published}</span>
              <span className="text-caption text-muted">публикувани</span>
            </p>
            <Link href={createPath} className="relative z-10 inline-flex min-h-11 items-center gap-2 self-start rounded-md border border-border-control bg-canvas px-3 text-label text-ink hover:bg-surface-soft">
              <Plus aria-hidden="true" className="size-4" /> {create}
            </Link>
          </li>;
        })}
      </ul>
    </section>

    <div className="grid gap-8 lg:grid-cols-[2fr_1fr]">
      <section aria-labelledby="recent-heading" className="min-w-0 space-y-4">
        <h2 id="recent-heading" className="text-title">Последни промени</h2>
        {overview.recent.length === 0
          ? <p className="rounded-lg bg-surface-soft p-5 text-muted">Още няма записи. Започни с автор или урок.</p>
          : <ol className="divide-y divide-hairline rounded-lg border border-hairline bg-surface-card">
            {overview.recent.map(({ kind, id, label, published, updatedAt }) => <li key={`${kind}-${id}`}>
              <Link href={editorialEditPath(kind, id)} className="flex min-h-14 items-center gap-3 px-4 py-3 hover:bg-surface-soft">
                <span className="w-28 shrink-0 text-caption text-muted">{presentation[kind].singular}</span>
                <span className="min-w-0 flex-1 truncate text-ink">{label}</span>
                <span className={cn("shrink-0 rounded-full px-2 py-0.5 text-caption", published ? "bg-surface-strong text-ink" : "border border-dashed border-border-control text-muted")}>
                  {published ? "Публикуван" : "Чернова"}
                </span>
                <time dateTime={updatedAt.toISOString()} className="hidden w-32 shrink-0 text-right text-caption text-muted sm:block">{updatedFormat.format(updatedAt)}</time>
              </Link>
            </li>)}
          </ol>}
      </section>

      <section aria-labelledby="activity-heading" className="min-w-0 space-y-4">
        <h2 id="activity-heading" className="text-title">Последните 7 дни</h2>
        <dl className="grid gap-3 rounded-lg bg-surface-soft p-5">
          <ActivityRow label="Започнати упражнения" value={practiceStarted} />
          <ActivityRow label="Започнати пробни матури" value={examsStarted} />
          <ActivityRow label="Завършени опита" value={completed} />
        </dl>
        <p className="text-caption text-muted">Само общ брой. Не се пази кой е решавал.</p>
      </section>
    </div>
  </div>;
}

function ActivityRow({ label, value }: { readonly label: string; readonly value: number }) {
  return <div className="flex items-baseline justify-between gap-4">
    <dt className="text-muted">{label}</dt>
    <dd className="font-serif text-title tabular-nums text-ink">{value}</dd>
  </div>;
}
