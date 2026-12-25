import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { ArrowLeft } from "lucide-react";

import { BackToTop } from "@/components/back-to-top";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { StudyText } from "@/components/learning-content";
import { Feedback } from "@/components/ui/feedback";
import { countPhrase } from "@/features/learning/catalog-text";
import { DetailHeader, detailHeadingId } from "@/features/learning/components/detail-header";
import { formatLifespan } from "@/features/literature/years";
import { LearningCard, sceneGridClass } from "@/features/learning/components/learning-card";
import { readPublicAuthor } from "@/features/learning/server/page-reading";
import { learningPageMetadata, missingLearningMetadata, studyDescription } from "@/features/learning/server/page-metadata";
import { listPublishedAuthorWorks } from "@/features/literature/server/catalog";
import { sceneForAuthor } from "@/features/scenes/scene-names";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  await connection();
  const { slug } = await params;
  const author = await readPublicAuthor(slug);
  return author ? learningPageMetadata(author.name, studyDescription(author.context, `Произведения и контекст за ${author.name}.`), `/avtori/${encodeURIComponent(author.slug)}`) : missingLearningMetadata();
}

export default async function AuthorPage({ params }: { params: Promise<{ slug: string }> }) {
  await connection();
  const { slug } = await params;
  const author = await readPublicAuthor(slug);
  if (!author) notFound();
  const works = await listPublishedAuthorWorks(slug);
  const lifespan = formatLifespan(author.birthYear, author.deathYear);
  return <article className="space-y-8 md:space-y-12">
    <div className="flex flex-wrap items-center justify-between gap-x-6">
      <Breadcrumbs items={[{ label: "Литература", href: "/literatura" }, { label: "Автори", href: "/avtori" }, { label: author.name }]} />
      <Link href="/avtori" prefetch={true} className="inline-flex min-h-11 items-center gap-2 text-label text-primary underline underline-offset-4">
        <ArrowLeft aria-hidden="true" className="size-4" />Всички автори
      </Link>
    </div>
    <DetailHeader kind="author" slug={author.slug} eyebrow={lifespan ? <>Автор · <span className="tabular-nums text-ink">{lifespan}</span></> : "Автор"} title={author.name}
      scene={sceneForAuthor(author.slug, works)}>
      <p className="text-caption text-muted">{works.length > 0 ? countPhrase(works.length, "публикувано произведение", "публикувани произведения") : "Все още без публикувани произведения"}</p>
    </DetailHeader>
    <div className="learning-reveal space-y-12">
      {author.context?.trim() && <section aria-labelledby="author-context" className="space-y-4">
        <h2 id="author-context" className="section-heading">Контекст</h2>
        <StudyText text={author.context} />
      </section>}
      <section aria-labelledby="author-works" className="space-y-4">
        <h2 id="author-works" className="section-heading">Произведения</h2>
        {works.length > 0
          ? <ul className={sceneGridClass}>{works.map((work) => <li key={work.slug} className="min-w-0">
            <LearningCard kind="work" slug={work.slug} href={`/literatura/${encodeURIComponent(work.slug)}`} title={work.title} titleLevel="h3" scene={work.scene}
              eyebrow={[work.year, work.genre].filter(Boolean).join(" · ") || undefined} actionLabel="Към произведението" />
          </li>)}</ul>
          : <Feedback>Все още няма публикувани произведения от този автор.</Feedback>}
      </section>
    </div>
    <BackToTop headingId={detailHeadingId} />
  </article>;
}
