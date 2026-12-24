import type { StarterBlueprintTask, StarterExam } from "./types.ts";

/**
 * One exam configuration for both mock exams, modelled on the official exam of 20 May 2026
 * as recorded in documentation/EXAM_BLUEPRINT.md: three parts of 60, 60, and 120 minutes,
 * 41 tasks, 100 points (37 + 33 + 30). It stays CONDITIONAL: the 2027 specification is not
 * verified, and the gaps below say where the model simplifies the real exam.
 */
export const starterExamConfigurationId = "5e1ec7ed-0000-4000-8000-00000000e000";

const partOne: readonly StarterBlueprintTask[] = [
  { type: "MULTIPLE_CHOICE", count: 7, points: 1 }, // tasks 1–7
  { type: "SHORT_RESPONSE", count: 6, points: 2 }, // tasks 8–13
  { type: "MULTIPLE_CHOICE", count: 4, points: 1 }, // tasks 14–17
  { type: "SHORT_RESPONSE", count: 2, points: 3 }, // tasks 18–19
  { type: "SHORT_RESPONSE", count: 1, points: 2 }, // task 20
  { type: "EXTENDED_RESPONSE", count: 1, points: 6 }, // task 21, short text
];

const partTwo: readonly StarterBlueprintTask[] = [
  { type: "SHORT_RESPONSE", count: 2, points: 2 }, // tasks 22–23, vocabulary
  { type: "MULTIPLE_CHOICE", count: 11, points: 1 }, // tasks 24–34, literature
  { type: "SHORT_RESPONSE", count: 3, points: 2 }, // tasks 35–37
  { type: "SHORT_RESPONSE", count: 2, points: 3 }, // tasks 38–39
  { type: "EXTENDED_RESPONSE", count: 1, points: 6 }, // task 40, short text
];

const partThree: readonly StarterBlueprintTask[] = [
  { type: "ARGUMENTATIVE_WRITING", count: 1, points: 30 }, // task 41, essay or interpretive composition
];

export const starterExamConfiguration = {
  id: starterExamConfigurationId,
  targetYear: 2027,
  session: "Пробни матури по модела от 2026 г.",
  version: 1,
  verification: "CONDITIONAL" as const,
  blueprint: {
    formatVersion: 1 as const,
    sections: [
      { durationMinutes: 60, tasks: partOne },
      { durationMinutes: 60, tasks: partTwo },
      { durationMinutes: 120, tasks: partThree },
    ],
    sources: [
      "https://www.mon.bg/nfs/2026/05/dzi_bel_otgovori_20.05.2026.pdf",
      "https://www.mon.bg/nfs/2021/09/bel_pril16-n7-2016.pdf",
    ],
    // The date of the editorial record this model follows (documentation/EXAM_BLUEPRINT.md).
    checkedOn: "2026-11-03",
    reviewer: "Чернова (AI), чака редакторски преглед",
    gaps: [
      "Моделът следва изпита от 20 май 2026 г.; програмата и спецификацията за 2027 г. не са потвърдени.",
      "Разпределението на точките между отделните отворени задачи е приблизително; сборовете по части (37, 33, 30) следват ключа от 2026 г.",
      "Отворените задачи с няколко части (преписване, попълване, съпоставяне) са сведени до кратък отговор с един точен отговор.",
      "Литературните задачи на изпита използват непознати текстове; тук въпросите са върху творби от учебната програма.",
      "Писмените задачи (21, 40, 41) се оценяват чрез самооценка; официалните критерии за тях не са намерени.",
    ],
    passingPoints: null,
  },
};

/** The text seeded before #291. The seed replaces it where no editor has changed it. */
export const previousStarterExamDescription =
  "Пробна матура, моделирана по структурата на официалния изпит от 20 май 2026 г.: три части, 41 задачи, 240 минути. Въпросите са оригинални чернови, подготвени с помощта на AI, и трябва да бъдат проверени от редактор преди пускането на сайта.";

const sharedDescription =
  "Примерен вариант за упражнение по структурата на матурата от 20 май 2026 г.: три части, 41 задачи, 240 минути. Въпросите още не са проверени от учител и може да има грешки, затова сверявай важното с учебника си.";

/**
 * Question numbers follow the slots of the blueprint in order. The unit test checks that
 * every question's type and points fit its slot, so a reordering mistake cannot slip in.
 */
export const starterExams: readonly StarterExam[] = [
  {
    id: "5e1ec7ed-0000-4000-8000-00000000e001",
    title: "Пробна матура 1",
    description: sharedDescription,
    questionNumbers: [
      101, 102, 103, 104, 105, 106, 107,
      201, 202, 203, 204, 205, 206,
      108, 109, 110, 111,
      207, 208,
      209,
      301,
      210, 211,
      401, 402, 403, 404, 405, 406, 407, 408, 409, 410, 411,
      501, 502, 503,
      504, 505,
      601,
      701,
    ],
  },
  {
    id: "5e1ec7ed-0000-4000-8000-00000000e002",
    title: "Пробна матура 2",
    description: sharedDescription,
    questionNumbers: [
      112, 113, 114, 115, 116, 117, 118,
      212, 213, 214, 215, 216, 217,
      119, 120, 121, 122,
      218, 219,
      220,
      302,
      221, 222,
      412, 413, 414, 415, 416, 417, 418, 419, 420, 421, 422,
      506, 507, 508,
      509, 510,
      602,
      702,
    ],
  },
];

/** The blueprint slots in exam order, one entry per question position. */
export function starterExamSlots(): StarterBlueprintTask[] {
  return starterExamConfiguration.blueprint.sections.flatMap((section) =>
    section.tasks.flatMap((task) => Array.from({ length: task.count }, () => task)));
}
