import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { ReactNode } from "react";

import { SharedElement } from "./shared-element";
import type { LearningRecordKind } from "./transition-names";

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
  return <SharedElement kind={kind} slug={slug} part="surface">
    <div className="group relative flex h-full min-w-0 flex-col gap-3 rounded-lg bg-surface-card p-4 transition-shadow duration-(--duration-fast) ease-standard hover:shadow-[inset_0_0_0_1px_var(--border-control)] motion-reduce:transition-none md:p-6">
      {eyebrow && <div className="text-caption text-muted">{eyebrow}</div>}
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
        {actionLabel}<ArrowRight className="size-4" />
      </p>
    </div>
  </SharedElement>;
}
