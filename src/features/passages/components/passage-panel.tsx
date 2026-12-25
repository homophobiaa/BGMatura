import { BookOpenText, ChevronDown } from "lucide-react";
import type { ReactNode } from "react";
import { LearningContent } from "@/components/learning-content";
import { ContentImageFigure } from "@/features/images/components/content-image";
import { passageGroup, passagesOf, type Passage } from "../passage";

/**
 * The texts a question refers to. Each one is a native disclosure, so it can be folded away on a
 * phone and works without JavaScript.
 */
export function PassagePanel({ passages, label, defaultOpen = true }: { passages: readonly Passage[]; label: string; defaultOpen?: boolean }) {
  return <section aria-label={label} className="min-w-0 space-y-3">
    <p className="flex items-center gap-2 text-label text-muted"><BookOpenText aria-hidden="true" className="size-4 shrink-0 text-primary" />{label}</p>
    {passages.map((passage) => <details key={passage.id} open={defaultOpen} className="group rounded-lg border border-hairline bg-canvas">
      <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 rounded-lg px-4 py-3 text-label text-ink [overflow-wrap:anywhere] [&::-webkit-details-marker]:hidden">
        {passage.title}
        <ChevronDown aria-hidden="true" className="size-5 shrink-0 text-muted transition-transform duration-(--duration-fast) group-open:rotate-180 motion-reduce:transition-none" />
      </summary>
      <div className="space-y-4 border-t border-hairline p-4 [overflow-wrap:anywhere]">
        {passage.image && <ContentImageFigure image={passage.image} />}
        <LearningContent content={passage.content} />
        {passage.attribution && <p className="text-caption text-muted">Източник: {passage.attribution}</p>}
      </div>
    </details>)}
  </section>;
}

type QuestionList = readonly { readonly passageIds: readonly string[] }[];

/** For example "Текст към въпроси 3–5": which consecutive questions use the same texts. */
export function passageLabel(questions: QuestionList, index: number, nouns: { one: string; many: string }): string {
  const { first, last } = passageGroup(questions, index);
  const text = (questions[index]?.passageIds.length ?? 0) > 1 ? "Текстове" : "Текст";
  return first === last ? `${text} към ${nouns.one} ${index + 1}` : `${text} към ${nouns.many} ${first + 1}–${last + 1}`;
}

/**
 * Puts a question beside its texts on a wide screen and under them on a phone. The panel is keyed by the
 * texts, so it stays as the student left it while moving between questions on the same ones. The
 * question keeps its place in the tree either way, so moving to a question without a text never resets it.
 */
export function QuestionBesidePassages({ questions, index, passages, nouns, children }: {
  questions: QuestionList; index: number; passages: readonly Passage[]; nouns: { one: string; many: string }; children: ReactNode;
}) {
  const question = questions[index];
  const shown = question ? passagesOf(question, passages) : [];
  return <div className={shown.length > 0 ? "grid gap-6 xl:grid-cols-2 xl:items-start" : undefined}>
    {shown.length > 0 && <PassagePanel key={shown.map(({ id }) => id).join()} passages={shown} label={passageLabel(questions, index, nouns)} />}
    <div className="min-w-0">{children}</div>
  </div>;
}
