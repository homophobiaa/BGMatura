import { learningContentSchema, type LearningContent as LearningDocument } from "@/features/learning/content";

type Inline = Extract<LearningDocument["blocks"][number], { type: "paragraph" }>["content"][number];

function InlineText({ content }: { content: Inline[] }) {
  return <>{content.map((inline, index) => inline.type === "text" ? inline.text :
    <a key={index} className="text-primary underline underline-offset-4" href={inline.href}>{inline.text}</a>)}</>;
}

/** A section of a lesson that a reader can jump to: one per level-2 heading. */
export type ContentChapter = { id: string; title: string };

function headingId(prefix: string, blockIndex: number) {
  return `${prefix}${blockIndex}`;
}

/**
 * The level-2 headings of a document, with the ids `LearningContent` gives them when it is
 * rendered with the same `headingIdPrefix`. Invalid documents have no chapters.
 */
export function learningContentChapters(content: unknown, headingIdPrefix: string): ContentChapter[] {
  const parsed = learningContentSchema.safeParse(content);
  if (!parsed.success) return [];
  return parsed.data.blocks.flatMap((block, index) => block.type === "heading" && block.level === 2
    ? [{ id: headingId(headingIdPrefix, index), title: block.text }] : []);
}

/**
 * Render only validated blocks as React text nodes. Raw HTML is never interpreted.
 * With `headingIdPrefix`, headings get stable ids so a table of contents can link to them.
 */
export function LearningContent({ content, headingIdPrefix }: { content: unknown; headingIdPrefix?: string }) {
  const parsed = learningContentSchema.safeParse(content);
  if (!parsed.success || parsed.data.blocks.length === 0) return <p role="status">Материалът временно не е достъпен.</p>;

  return (
    <div className="learning-content max-w-reading space-y-6 font-serif text-body-lg">
      {parsed.data.blocks.map((block, index) => {
        switch (block.type) {
          case "heading": {
            const id = headingIdPrefix === undefined ? undefined : headingId(headingIdPrefix, index);
            return block.level === 2 ? <h2 key={index} id={id}>{block.text}</h2> : <h3 key={index} id={id}>{block.text}</h3>;
          }
          case "paragraph":
            return <p key={index} className="whitespace-pre-wrap"><InlineText content={block.content} /></p>;
          case "list": {
            const List = block.ordered ? "ol" : "ul";
            return <List key={index} className={block.ordered ? "list-decimal space-y-2 pl-6" : "list-disc space-y-2 pl-6"}>
              {block.items.map((item, itemIndex) => <li key={itemIndex}><InlineText content={item} /></li>)}
            </List>;
          }
          case "example":
            return <aside key={index} aria-label={block.title} className="rounded-lg bg-surface-soft p-6">
              <p className="mb-2 font-sans text-label text-ink"><span className="reading-highlight">{block.title}</span></p>
              <p className="whitespace-pre-wrap"><InlineText content={block.content} /></p>
            </aside>;
          case "quotation":
            return <figure key={index} className="border-l-2 border-border-control pl-6">
              <blockquote className="whitespace-pre-wrap"><InlineText content={block.content} /></blockquote>
              {block.attribution && <figcaption className="mt-2 font-sans text-caption text-muted">{block.attribution}</figcaption>}
            </figure>;
        }
      })}
    </div>
  );
}

/** Existing author/work fields are plain text; they share the same safe renderer. */
export function StudyText({ text }: { text: string }) {
  return <p className="study-text max-w-reading whitespace-pre-wrap font-serif text-body-lg">{text}</p>;
}
