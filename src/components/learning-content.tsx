import { LessonChoice } from "@/features/learning/components/lesson-choice";
import { Comparison, RuleSheet } from "@/features/learning/components/lesson-rules";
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
              <p className="mb-2 font-sans text-label text-ink">{block.title}</p>
              <p className="whitespace-pre-wrap"><InlineText content={block.content} /></p>
            </aside>;
          case "quotation":
            return <figure key={index} className="border-l-2 border-border-control pl-6">
              <blockquote className="whitespace-pre-wrap"><InlineText content={block.content} /></blockquote>
              {block.attribution && <figcaption className="mt-2 font-sans text-caption text-muted">{block.attribution}</figcaption>}
            </figure>;
          case "table":
            // A wide table scrolls inside its own focusable region, so the page never scrolls sideways.
            return <div key={index} role="region" aria-label={block.caption} tabIndex={0} className="overflow-x-auto rounded-md border border-hairline">
              <table className="w-full border-collapse text-left font-sans text-body">
                <caption className="p-3 text-left text-label text-ink">{block.caption}</caption>
                <thead className="bg-surface-soft"><tr>{block.headers.map((header, column) => header
                  ? <th key={column} scope="col" className="border-t border-hairline px-3 py-2 align-bottom text-label text-ink">{header}</th>
                  : <td key={column} className="border-t border-hairline px-3 py-2" />)}</tr></thead>
                <tbody>{block.rows.map((row, rowIndex) => <tr key={rowIndex}>
                  {row.map((value, column) => <td key={column} className="border-t border-hairline px-3 py-2 align-top">{value}</td>)}
                </tr>)}</tbody>
              </table>
            </div>;
          case "rule": return <RuleSheet key={index} rule={block} />;
          case "comparison": return <Comparison key={index} comparison={block} />;
          case "choice": return <LessonChoice key={index} choice={block} />;
        }
      })}
    </div>
  );
}

/** Existing author/work fields are plain text; they share the same safe renderer. */
export function StudyText({ text, lead = false }: {
  text: string;
  /** The opening of a page, set larger than the rest. */
  lead?: boolean;
}) {
  return <p className={`study-text max-w-reading whitespace-pre-wrap font-serif ${lead ? "text-[1.3125rem] leading-normal" : "text-body-lg"}`}>{text}</p>;
}
