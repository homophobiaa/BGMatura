import Link from "next/link";
import { ArrowRight, BookOpen, Feather, PenLine } from "lucide-react";
import type { ReactNode } from "react";

import { SharedElement } from "./shared-element";
import type { LearningRecordKind } from "./transition-names";

/** A decorative mark per kind of record, so a grid of cards reads at a glance. */
const kindIcons = { work: BookOpen, author: Feather, lesson: PenLine } as const satisfies Record<LearningRecordKind, unknown>;

/**
 * A catalog card for a work, an author, or a lesson. The whole card is one large target: the
 * title link stretches over it, while links inside `children` stay separately clickable.
 * Its surface and title morph into the detail page header (#184), so the link prefetches the
 * full page: the morph only pairs when the next page can render in the same commit.
 */
export function LearningCard({ kind, slug, href, title, titleLevel = "h2", eyebrow, children, actionLabel }: {
  kind: LearningRecordKind;
  slug: string;
  href: string;
  title: string;
  titleLevel?: "h2" | "h3";
  eyebrow?: ReactNode;
  children?: ReactNode;
  /** Decorative call to action at the bottom, for example „Прочети“. */
  actionLabel: string;
}) {
  const Heading = titleLevel;
  const KindIcon = kindIcons[kind];
  return <SharedElement kind={kind} slug={slug} part="surface">
    <div className="card-lift group flex h-full min-w-0 flex-col gap-3 rounded-lg bg-surface-card p-4 md:p-6">
      <div className="flex items-start justify-between gap-3">
        {eyebrow ? <div className="text-caption text-muted">{eyebrow}</div> : <span />}
        <span aria-hidden="true" className="icon-badge size-10 [&_svg]:size-5"><KindIcon /></span>
      </div>
      <SharedElement kind={kind} slug={slug} part="title">
        <Heading className="font-serif text-title text-ink">
          <Link href={href} prefetch={true}
            className="text-primary underline decoration-1 underline-offset-4 group-hover:decoration-2 focus-visible:outline-none after:absolute after:inset-0 after:rounded-lg focus-visible:after:outline-2 focus-visible:after:outline-offset-2 focus-visible:after:outline-primary [overflow-wrap:anywhere]">
            {title}
          </Link>
        </Heading>
      </SharedElement>
      {children && <div className="flex min-w-0 flex-col gap-3 [&_a]:relative [&_a]:z-10">{children}</div>}
      <p aria-hidden="true" className="mt-auto flex items-center gap-2 pt-2 text-label text-muted group-hover:text-primary">
        {actionLabel}<ArrowRight className="card-arrow size-4" />
      </p>
    </div>
  </SharedElement>;
}
