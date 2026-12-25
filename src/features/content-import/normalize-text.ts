/** For matching names and finding repeated questions. Never for grading. */
export function normalizeText(text: string): string {
  return text.normalize("NFC").toLocaleLowerCase("bg-BG").split(/[^\p{L}\p{N}]+/u).filter(Boolean).join(" ");
}
