"use client";

import { Check, Plus, Search } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Feedback } from "@/components/ui/feedback";
import { Input, inputClassName } from "@/components/ui/input";
import type { ExamQuestionSummary } from "../exam-draft";
import { assessmentModeLabels, questionTypeLabels, questionTypes } from "../question-list-filters";

type TopicChoice = { id: string; title: string };

const questionPageSchema = z.object({
  record: z.object({
    items: z.array(z.object({
      id: z.uuid(),
      prompt: z.string(),
      type: z.enum(questionTypes),
      assessmentMode: z.enum(["OBJECTIVE", "SELF_REVIEW", "UNGRADED"]),
      status: z.enum(["DRAFT", "PUBLISHED"]),
      topics: z.array(z.string()),
      maximumPoints: z.number().nullable(),
    })),
    total: z.number(),
    page: z.number(),
    pageCount: z.number(),
  }),
});

type QuestionPage = z.infer<typeof questionPageSchema>["record"];
type Filters = { query: string; type: string; topicId: string; status: string; page: number };

const initialFilters: Filters = { query: "", type: "all", topicId: "", status: "PUBLISHED", page: 1 };

function searchPath(filters: Filters): string {
  const parameters = new URLSearchParams();
  if (filters.query.trim()) parameters.set("q", filters.query.trim());
  if (filters.type !== "all") parameters.set("type", filters.type);
  if (filters.topicId) parameters.set("topic", filters.topicId);
  if (filters.status !== "all") parameters.set("status", filters.status);
  if (filters.page > 1) parameters.set("page", String(filters.page));
  return `/api/admin/questions?${parameters.toString()}`;
}

/**
 * Searches the shared question bank and adds references to the exam. It never creates
 * or copies questions: adding only links an existing bank record. Its own form lives
 * outside the exam form, so searching never submits or dirties the exam.
 */
export function ExamQuestionPicker({ topics, selectedIds, disabled, onAdd }: {
  topics: TopicChoice[];
  selectedIds: ReadonlySet<string>;
  disabled: boolean;
  onAdd: (question: ExamQuestionSummary) => void;
}) {
  const [draftFilters, setDraftFilters] = useState<Filters>(initialFilters);
  const [filters, setFilters] = useState<Filters>(initialFilters);
  const [result, setResult] = useState<QuestionPage | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    // A newer search replaces an older one, so a slow answer cannot overwrite a fresh result.
    let current = true;
    async function load() {
      try {
        const response = await fetch(searchPath(filters), { headers: { Accept: "application/json" }, cache: "no-store" });
        const parsed = questionPageSchema.safeParse(await response.json());
        if (!current) return;
        if (response.ok && parsed.success) setResult(parsed.data.record);
        setFailed(!response.ok || !parsed.success);
      } catch {
        if (current) setFailed(true);
      } finally {
        if (current) setLoading(false);
      }
    }
    void load();
    return () => { current = false; };
  }, [filters]);

  function changeFilters(next: Filters) {
    setLoading(true);
    setFilters(next);
  }

  function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    changeFilters({ ...draftFilters, page: 1 });
  }

  return <section id="exam-question-picker" aria-labelledby="picker-heading" className="space-y-4 rounded-lg bg-surface-soft p-4 md:p-6">
    <div className="space-y-1">
      <h2 id="picker-heading" className="text-title">Банка с въпроси</h2>
      <p className="text-caption text-muted">Добавянето свързва съществуващ въпрос. Нищо не се копира.</p>
    </div>

    <form role="search" aria-label="Търсене в банката с въпроси" onSubmit={search} className="space-y-3">
      <div>
        <label htmlFor="picker-query" className="mb-2 block text-label">Текст на условието</label>
        <Input id="picker-query" type="search" maxLength={200} value={draftFilters.query}
          onChange={(event) => setDraftFilters({ ...draftFilters, query: event.target.value })} />
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
        <div>
          <label htmlFor="picker-type" className="mb-2 block text-label">Вид</label>
          <select id="picker-type" className={inputClassName} value={draftFilters.type}
            onChange={(event) => setDraftFilters({ ...draftFilters, type: event.target.value })}>
            <option value="all">Всички видове</option>
            {questionTypes.map((type) => <option key={type} value={type}>{questionTypeLabels[type]}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="picker-status" className="mb-2 block text-label">Състояние</label>
          <select id="picker-status" className={inputClassName} value={draftFilters.status}
            onChange={(event) => setDraftFilters({ ...draftFilters, status: event.target.value })}>
            <option value="PUBLISHED">Публикувани</option>
            <option value="DRAFT">Чернови</option>
            <option value="all">Всички</option>
          </select>
        </div>
      </div>
      <div>
        <label htmlFor="picker-topic" className="mb-2 block text-label">Тема</label>
        <select id="picker-topic" className={inputClassName} value={draftFilters.topicId}
          onChange={(event) => setDraftFilters({ ...draftFilters, topicId: event.target.value })}>
          <option value="">Всички теми</option>
          {topics.map((topic) => <option key={topic.id} value={topic.id}>{topic.title}</option>)}
        </select>
      </div>
      <Button type="submit" variant="secondary" className="w-full"><Search aria-hidden="true" />Търси</Button>
    </form>

    {disabled && <p className="text-caption text-muted">Публикуваната матура не се променя. Свали я от публикация, за да добавяш въпроси.</p>}
    {failed && <Feedback tone="error">Въпросите не се заредиха. Опитай отново.</Feedback>}
    {loading && !result && <p className="text-caption text-muted" role="status">Зареждане…</p>}

    {result && <div aria-busy={loading} className="space-y-3 transition-opacity duration-(--duration-base) ease-standard aria-busy:opacity-60">
      <p className="text-caption text-muted" aria-live="polite">Намерени: {result.total}</p>
      {result.items.length === 0 && <p>Няма намерени резултати</p>}
      <ul aria-label="Резултати от банката" className="space-y-2">
        {result.items.map((item) => {
          const added = selectedIds.has(item.id);
          return <li key={item.id} className="space-y-2 rounded-md bg-canvas p-3">
            <p className="line-clamp-3 [overflow-wrap:anywhere]">{item.prompt}</p>
            <p className="text-caption text-muted">
              {questionTypeLabels[item.type]} · {assessmentModeLabels[item.assessmentMode]}
              {item.maximumPoints !== null && <> · {item.maximumPoints.toLocaleString("bg-BG")} т.</>}
              {item.topics.length > 0 && <> · {item.topics.join(", ")}</>}
            </p>
            {item.status === "DRAFT" && <p className="text-caption text-warning">Чернова: матурата не може да се публикува с нея.</p>}
            <Button type="button" variant="secondary" disabled={disabled || added}
              aria-label={added ? `Вече е добавен: ${item.prompt.slice(0, 80)}` : `Добави: ${item.prompt.slice(0, 80)}`}
              onClick={() => onAdd({ ...item, changedSinceExamSave: false })}>
              {added ? <><Check aria-hidden="true" />Добавен</> : <><Plus aria-hidden="true" />Добави</>}
            </Button>
          </li>;
        })}
      </ul>
      {result.pageCount > 1 && <nav aria-label="Страници в банката" className="flex items-center justify-between gap-2">
        <Button type="button" variant="secondary" disabled={loading || result.page <= 1}
          onClick={() => changeFilters({ ...filters, page: result.page - 1 })}>Предишна</Button>
        <span className="text-caption">{result.page} / {result.pageCount}</span>
        <Button type="button" variant="secondary" disabled={loading || result.page >= result.pageCount}
          onClick={() => changeFilters({ ...filters, page: result.page + 1 })}>Следваща</Button>
      </nav>}
    </div>}
  </section>;
}
