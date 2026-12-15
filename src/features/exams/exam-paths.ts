/** Public URLs of the exam flow, in one place so links and redirects cannot drift apart. */
export const examCatalogPath = "/matura";

export function examStartPath(examId: string): string {
  return `/matura/${encodeURIComponent(examId)}`;
}

export function examAttemptPath(attemptId: string): string {
  return `/matura/opit/${encodeURIComponent(attemptId)}`;
}

export function examResultPath(attemptId: string): string {
  return `/rezultati/${encodeURIComponent(attemptId)}`;
}
