import { z } from "zod";

/** Query-string filters for the admin exam list. Invalid values fall back to defaults. */
export const examListPageSize = 20;

const filtersSchema = z.object({
  query: z.string().trim().max(200).catch(""),
  status: z.enum(["all", "DRAFT", "PUBLISHED"]).catch("all"),
  targetYear: z.coerce.number().int().min(2000).max(2200).nullable().catch(null),
  page: z.coerce.number().int().min(1).max(10000).catch(1),
});

export type ExamListFilters = z.infer<typeof filtersSchema>;

function single(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export function readExamListFilters(searchParams: Record<string, string | string[] | undefined>): ExamListFilters {
  const year = single(searchParams.year);
  return filtersSchema.parse({
    query: single(searchParams.q) ?? "",
    status: single(searchParams.status) ?? "all",
    targetYear: year ? year : null,
    page: single(searchParams.page) ?? 1,
  });
}

export function examListHref(filters: ExamListFilters, changes: Partial<ExamListFilters> = {}): string {
  const next = { ...filters, ...changes };
  const parameters = new URLSearchParams();
  if (next.query) parameters.set("q", next.query);
  if (next.status !== "all") parameters.set("status", next.status);
  if (next.targetYear !== null) parameters.set("year", String(next.targetYear));
  if (next.page > 1) parameters.set("page", String(next.page));
  const search = parameters.toString();
  return search ? `/admin/exams?${search}` : "/admin/exams";
}
