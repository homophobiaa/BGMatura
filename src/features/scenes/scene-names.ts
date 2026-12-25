/** The nine programme themes; each has a picture called `theme-<slug>`. */
const themes = [
  "rodnoto-i-chuzhdoto", "minaloto-i-pametta", "obshtestvoto-i-vlastta", "zhivotat-i-smartta", "prirodata",
  "lyubovta", "vyarata-i-nadezhdata", "trudat-i-tvorchestvoto", "izborat-i-razdvoenieto",
] as const;

/**
 * Works with a scene of their own, by the work's slug. Kept apart from the drawings, so that a page can choose a
 * picture without loading how it is drawn; a test keeps the two lists the same.
 */
const works = [
  "albena", "andreshko", "az-iskam-da-te-pomnya-vse-taka", "balada-za-georg-henih", "balkanski-sindrom", "bay-ganyo",
  "bay-ganyo-zhurnalist", "borba", "cherna-pesen", "chesten-krast", "cis-moll", "da-se-zavarnesh-v-bashtinata-kashta",
  "do-moeto-parvo-libe", "dve-dushi", "dve-hubavi-ochi", "epopeya-na-zabravenite", "geratsite", "gradushka",
  "hadzhi-dimitar", "istoria", "kolko-si-hubava", "kradetsat-na-praskovi", "molitva", "moyata-molitva", "noev-kovcheg",
  "novoto-grobishte-nad-slivnitsa", "obesvaneto-na-vasil-levski", "paisiy", "pesenta-na-koleletata", "pismo",
  "po-zhitsata", "pod-igoto", "posveshtenie", "potomka", "predi-da-se-rodya-i-sled-tova", "pri-rilskia-manastir",
  "prikazka-za-stalbata", "shibil", "spasova-mogila", "spi-ezeroto", "stihiya", "tyutyun", "vetrenata-melnitsa",
  "vyara", "zatochenitsi", "zhelezniyat-svetilnik", "zimni-vecheri",
] as const;

export type SceneName = (typeof works)[number] | `theme-${(typeof themes)[number]}`;

/** Every scene there is a picture for. */
export const allSceneNames: readonly SceneName[] = [...works, ...themes.map((theme) => `theme-${theme}` as const)];

const known = new Set<string>(allSceneNames);
const isSceneName = (name: string): name is SceneName => known.has(name);

/** Pictures general enough for a work whose theme is not known either. */
const anywhere = ["theme-prirodata", "theme-rodnoto-i-chuzhdoto", "theme-izborat-i-razdvoenieto"] as const;

/**
 * The picture of a work: its own scene, else the picture of its theme, else one of the general ones, always the same
 * one for the same work. So a newly added work never looks unfinished.
 */
export function sceneForWork(slug: string, topicSlug?: string | null): SceneName {
  if (!slug.startsWith("theme-") && isSceneName(slug)) return slug;
  const themeName = `theme-${topicSlug ?? ""}`;
  if (isSceneName(themeName)) return themeName;
  const sum = [...slug].reduce((total, letter) => total + (letter.codePointAt(0) ?? 0), 0);
  return anywhere[sum % anywhere.length] ?? anywhere[0];
}

/** The picture of a theme of the programme. */
export const sceneForTheme = (topicSlug: string): SceneName => sceneForWork("", topicSlug);

/** Mock exams have no subject of their own: each gets the picture of a theme, always the same, so they are told apart. */
export function sceneForExam(id: string): SceneName {
  const sum = [...id].reduce((total, letter) => total + (letter.codePointAt(0) ?? 0), 0);
  return sceneForTheme(themes[sum % themes.length] ?? themes[0]);
}

/** An author is shown through one of their works: the first with a scene of its own. Never a photograph or a drawn face. */
export function sceneForAuthor(slug: string, works: readonly { readonly slug: string; readonly scene: SceneName }[]): SceneName {
  const work = works.find((candidate) => candidate.scene === candidate.slug) ?? works[0];
  return work?.scene ?? sceneForWork(slug);
}

/** The window a scene is seen through (DESIGN.md 6): a round-topped arch, as tall as the whole drawing. */
export const sceneArchClass = "aspect-[300/430] [border-radius:50%_50%_0.875rem_0.875rem/35%_35%_0.875rem_0.875rem]";

/** Landscapes that cross a whole page. They belong to a page, never to a work. */
export const wideSceneNames = ["wide-practice", "wide-home", "wide-home-phone", "wide-language", "wide-exam", "wide-lost"] as const;
/** A scene continued to the left, for the head of a page about the work. */
type PanoramaName = `panorama-${SceneName}`;
export const panoramaOf = (scene: SceneName): PanoramaName => `panorama-${scene}`;
export type WideSceneName = (typeof wideSceneNames)[number] | PanoramaName;
export const isWideScene = (name: SceneName | WideSceneName): name is WideSceneName => name.startsWith("wide-") || name.startsWith("panorama-");

/** The width and height of the drawing. */
export function sceneSize(name: SceneName | WideSceneName): readonly [number, number] {
  if (name === "wide-practice") return [1440, 250];
  if (name === "wide-home" || name === "wide-home-phone") return [1440, 820];
  return [isWideScene(name) ? 1440 : 300, 430];
}

export const sceneFile = (name: SceneName | WideSceneName): string => `/scenes/${name}.svg`;
