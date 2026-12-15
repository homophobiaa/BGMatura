import type { StarterTopic } from "./types.ts";

/**
 * Bulgarian-language topics form a small tree: lessons and questions hang from the leaves.
 * Literature topics are the nine themes of the "Диалогични прочити" module in the exam
 * programme (see documentation/EXAM_BLUEPRINT.md); literature questions are filed under them.
 */
export const starterTopics: readonly StarterTopic[] = [
  { slug: "pravopis", subject: "BULGARIAN_LANGUAGE", title: "Правопис", position: 0 },
  { slug: "palen-i-kratak-chlen", subject: "BULGARIAN_LANGUAGE", title: "Пълен и кратък член", position: 0, parentSlug: "pravopis" },
  { slug: "slyato-poluslyato-razdelno", subject: "BULGARIAN_LANGUAGE", title: "Слято, полуслято и разделно писане", position: 1, parentSlug: "pravopis" },
  { slug: "glasni-i-saglasni", subject: "BULGARIAN_LANGUAGE", title: "Правопис на гласни и съгласни", position: 2, parentSlug: "pravopis" },

  { slug: "punktuatsiya", subject: "BULGARIAN_LANGUAGE", title: "Пунктуация", position: 1 },
  { slug: "zapetaya-v-slozhnoto-izrechenie", subject: "BULGARIAN_LANGUAGE", title: "Запетая в сложното изречение", position: 0, parentSlug: "punktuatsiya" },
  { slug: "zapetaya-pri-obosobeni-chasti", subject: "BULGARIAN_LANGUAGE", title: "Запетая при обособени части и обръщения", position: 1, parentSlug: "punktuatsiya" },

  { slug: "ezikovi-normi", subject: "BULGARIAN_LANGUAGE", title: "Езикови норми", position: 2 },
  { slug: "leksikalni-normi", subject: "BULGARIAN_LANGUAGE", title: "Лексикални норми", position: 0, parentSlug: "ezikovi-normi" },
  { slug: "gramatichni-normi", subject: "BULGARIAN_LANGUAGE", title: "Граматични норми", position: 1, parentSlug: "ezikovi-normi" },

  { slug: "tekst-i-stil", subject: "BULGARIAN_LANGUAGE", title: "Текст и стил", position: 3 },
  { slug: "funktsionalni-stilove", subject: "BULGARIAN_LANGUAGE", title: "Функционални стилове", position: 0, parentSlug: "tekst-i-stil" },
  { slug: "argumentativen-tekst", subject: "BULGARIAN_LANGUAGE", title: "Аргументативен текст", position: 1, parentSlug: "tekst-i-stil" },
  { slug: "analiz-na-hudozhestven-tekst", subject: "BULGARIAN_LANGUAGE", title: "Анализ на художествен текст", position: 2, parentSlug: "tekst-i-stil" },

  { slug: "rodnoto-i-chuzhdoto", subject: "LITERATURE", title: "Родното и чуждото", position: 0 },
  { slug: "minaloto-i-pametta", subject: "LITERATURE", title: "Миналото и паметта", position: 1 },
  { slug: "obshtestvoto-i-vlastta", subject: "LITERATURE", title: "Обществото и властта", position: 2 },
  { slug: "zhivotat-i-smartta", subject: "LITERATURE", title: "Животът и смъртта", position: 3 },
  { slug: "prirodata", subject: "LITERATURE", title: "Природата", position: 4 },
  { slug: "lyubovta", subject: "LITERATURE", title: "Любовта", position: 5 },
  { slug: "vyarata-i-nadezhdata", subject: "LITERATURE", title: "Вярата и надеждата", position: 6 },
  { slug: "trudat-i-tvorchestvoto", subject: "LITERATURE", title: "Трудът и творчеството", position: 7 },
  { slug: "izborat-i-razdvoenieto", subject: "LITERATURE", title: "Изборът и раздвоението", position: 8 },
];
