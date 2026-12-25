/**
 * Bulgarian wording for the public exam catalog, the start page and the result page.
 * Pure functions only, so the same labels are used everywhere and can be unit tested.
 */

import { brandName } from "@/lib/brand";

export type ExamClassification = "ORIGINAL" | "ADAPTED" | "OFFICIAL";
export type ExamVerification = "UNVERIFIED" | "CONDITIONAL" | "VERIFIED";

export const classificationLabels: Record<ExamClassification, { label: string; description: string }> = {
  ORIGINAL: {
    label: "Авторски вариант",
    description: `Съставен за ${brandName} по формата на матурата. Не е официален изпит.`,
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

/** Names of the official documents our exam configurations cite (documentation/EXAM_BLUEPRINT.md). */
const officialSourceNames: Readonly<Record<string, string>> = {
  "https://www.mon.bg/nfs/2026/05/dzi_bel_otgovori_20.05.2026.pdf": "Матура по БЕЛ от 20 май 2026 г. с отговори (МОН)",
  "https://www.mon.bg/nfs/2025/08/dzi-bel-22.08.2025-otgovori.pdf": "Матура по БЕЛ от 22 август 2025 г. с отговори (МОН)",
  "https://www.mon.bg/nfs/2024/05/dzi-bel_17052024-otgovori.pdf": "Матура по БЕЛ от 17 май 2024 г. с отговори (МОН)",
  "https://www.mon.bg/nfs/2021/09/bel_pril16-n7-2016.pdf": "Учебно-изпитна програма за матурата по БЕЛ (МОН)",
};

/** A name that tells sources apart: the document's title, or its site and file name when we have no title. */
export function sourceName(source: string): string {
  const officialName = officialSourceNames[source];
  if (officialName) return officialName;
  const { hostname, pathname } = new URL(source);
  const fileName = pathname.split("/").filter(Boolean).at(-1);
  return fileName ? `${hostname}: ${fileName}` : hostname;
}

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

const dateFormat = new Intl.DateTimeFormat("bg-BG", { dateStyle: "long", timeZone: "Europe/Sofia" });

/** An ISO date (YYYY-MM-DD) as "15 декември 2026 г.". */
export function formatCheckedOn(isoDate: string): string {
  return dateFormat.format(new Date(`${isoDate}T12:00:00Z`));
}
