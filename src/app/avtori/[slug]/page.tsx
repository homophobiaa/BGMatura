import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { ArrowLeft } from "lucide-react";

import { Breadcrumbs } from "@/components/breadcrumbs";
import { StudyText } from "@/components/learning-content";
import { Feedback } from "@/components/ui/feedback";
import { countPhrase } from "@/features/learning/catalog-text";
import { formatLifespan } from "@/features/literature/years";
import { SceneCard, sceneGridClass } from "@/features/learning/components/learning-card";
import { SceneHead } from "@/features/learning/components/scene-head";
import { PracticeCard, StudyLayout, StudySection } from "@/features/learning/components/study-layout";
import { readPublicAuthor } from "@/features/learning/server/page-reading";
import { learningPageMetadata, missingLearningMetadata, studyDescription } from "@/features/learning/server/page-metadata";
import { listPublishedAuthorWorks } from "@/features/literature/server/catalog";
import { StartPracticeButton } from "@/features/practice/components/start-practice-button";
import { readPracticeCatalog } from "@/features/practice/server/practice-topics";
import { sceneForAuthor } from "@/features/scenes/scene-names";

const readingArticleId = "author-article";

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
  const [works, practiceCatalog] = await Promise.all([listPublishedAuthorWorks(slug), readPracticeCatalog()]);
  const practiceWorkIds = works.map(({ id }) => id).filter((id) => practiceCatalog.works.some((work) => work.id === id));
  const lifespan = formatLifespan(author.birthYear, author.deathYear);
  const practice = practiceWorkIds.length > 0 && <PracticeCard title="Провери се" text={`Въпроси върху ${practiceWorkIds.length === 1 ? "произведението" : "произведенията"} на ${author.name}, с обяснение след всеки отговор.`}>
    <StartPracticeButton from={{ workIds: practiceWorkIds }} label="Упражни автора" />
  </PracticeCard>;
  return <article id={readingArticleId} className="reading-article study-page space-y-10 md:space-y-14">
    <SceneHead record={{ kind: "author", slug: author.slug }} title={author.name} scene={sceneForAuthor(author.slug, works)}
      breadcrumbs={<Breadcrumbs items={[{ label: "Автори", href: "/avtori" }, { label: author.name }]} />}>
      <p className="mt-3">{[lifespan, works.length > 0 ? countPhrase(works.length, "произведение", "произведения") : null].filter(Boolean).join(" · ")}</p>
    </SceneHead>
    {author.context?.trim() && <StudyLayout articleId={readingArticleId} chapters={[{ id: "author-context", title: "Контекст" }]} beside={practice}>
      <StudySection id="author-context" title="Контекст"><StudyText text={author.context} lead /></StudySection>
    </StudyLayout>}
    <section aria-labelledby="author-works">
      <h2 id="author-works" className="mb-6 text-[2rem]">Произведения</h2>
      {works.length > 0
        ? <ul className={sceneGridClass}>{works.map((work) => <li key={work.slug} className="min-w-0">
          <SceneCard kind="work" slug={work.slug} href={`/literatura/${encodeURIComponent(work.slug)}`} title={work.title} titleLevel="h3" scene={work.scene}
            detail={[work.year, work.genre].filter(Boolean).join(" · ") || undefined} />
        </li>)}</ul>
        : <Feedback>Все още няма публикувани произведения от този автор.</Feedback>}
    </section>
    {!author.context?.trim() && practice && <div className="max-w-md">{practice}</div>}
    <Link href="/avtori" prefetch={true} className="inline-flex min-h-11 items-center gap-2 text-label text-primary underline underline-offset-4">
      <ArrowLeft aria-hidden="true" className="size-4" />Всички автори
    </Link>
  </article>;
}
