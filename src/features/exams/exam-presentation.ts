/**
 * Bulgarian wording for the public exam catalog, the start page and the result page.
 * Pure functions only, so the same labels are used everywhere and can be unit tested.
 */

export type ExamClassification = "ORIGINAL" | "ADAPTED" | "OFFICIAL";
export type ExamVerification = "UNVERIFIED" | "CONDITIONAL" | "VERIFIED";

export const classificationLabels: Record<ExamClassification, { label: string; description: string }> = {
  ORIGINAL: {
    label: "Авторски вариант",
    description: "Съставен от редакторите на BG Matura по формата на матурата. Не е официален изпит.",
  },
  ADAPTED: {
    label: "Адаптиран вариант",
    description: "Съставен по материали от други източници, които са посочени. Не е официален изпит.",
  },
  OFFICIAL: {
    label: "Минала матура",
    description: "Въпроси от публикувана изпитна сесия. Източникът е посочен, а оценяването тук е само за упражнение.",
  },
};

export const verificationLabels: Record<ExamVerification, { label: string; description: string }> = {
  VERIFIED: {
    label: "Проверен формат",
    description: "Разпределението на задачите и времето е сверено с посочените официални източници.",
  },
  CONDITIONAL: {
    label: "Условен формат",
    description: "Структурата следва публичните източници, но не всичко в нея е потвърдено. Използвай варианта за упражнение, а не като точно копие на изпита.",
  },
  UNVERIFIED: {
    label: "Непроверен формат",
    description: "Форматът още не е проверен.",
  },
};

/** "45 мин", "1 ч", "3 ч 30 мин". */
export function formatDuration(totalMinutes: number): string {
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours === 0) return `${minutes} мин`;
  return minutes === 0 ? `${hours} ч` : `${hours} ч ${minutes} мин`;
}

/** Points with a decimal comma and at most two decimals, as Bulgarian students write them. */
export function formatPoints(points: number): string {
  return points.toLocaleString("bg-BG", { maximumFractionDigits: 2 });
}

export function countTasks(count: number): string {
  return count === 1 ? "1 задача" : `${count} задачи`;
}

export function countPoints(points: number): string {
  return points === 1 ? "1 точка" : `${formatPoints(points)} точки`;
}

const dateFormat = new Intl.DateTimeFormat("bg-BG", { dateStyle: "long", timeZone: "Europe/Sofia" });

/** An ISO date (YYYY-MM-DD) as "15 декември 2026 г.". */
export function formatCheckedOn(isoDate: string): string {
  return dateFormat.format(new Date(`${isoDate}T12:00:00Z`));
}
