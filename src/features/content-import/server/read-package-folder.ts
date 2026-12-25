import "server-only";
import { readFile, realpath } from "node:fs/promises";
import { isAbsolute, join, relative, resolve } from "node:path";
import { PackageError, parsePackage, type QuestionPackage, type RawPackagePart } from "../package-schema";
import { importSettingsSchema, type ImportSettings } from "../settings";

async function readOptional(path: string): Promise<Buffer | null> {
  try {
    return await readFile(path);
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "ENOENT") return null;
    throw error;
  }
}

function parseJson(file: Buffer, name: string): unknown {
  try {
    return JSON.parse(file.toString("utf8").replace(/^\uFEFF/, "")) as unknown;
  } catch {
    // The parser's own message quotes the file, which may contain answers.
    throw new PackageError([`${name}: not valid JSON.`]);
  }
}

async function readJson(folder: string, name: string): Promise<unknown> {
  const file = await readOptional(join(folder, name));
  if (!file) throw new PackageError([`${name}: the file is missing.`]);
  return parseJson(file, name);
}

async function readPart(folder: string, name: string): Promise<RawPackagePart> {
  const [questions, keys, feedback] = await Promise.all(["questions", "keys", "feedback"].map((file) => readJson(folder, `${name}/${file}.json`)));
  return { questions, keys, feedback };
}

/** Reads `data/` and, when present, `additional/`. Unverified drafts inside the package are never opened. */
export async function readPackageFolder(folder: string): Promise<QuestionPackage> {
  const hasAdditional = await readOptional(join(folder, "additional", "questions.json")) !== null;
  return parsePackage({
    catalog: await readJson(folder, "data/catalog.json"),
    main: await readPart(folder, "data"),
    additional: hasAdditional ? await readPart(folder, "additional") : null,
  });
}

/** Pictures are in `public/`. A path that leaves that folder, also through a link, is refused. */
export async function readPackageImage(folder: string, path: string): Promise<Buffer | null> {
  const root = resolve(folder, "public");
  const file = resolve(root, path);
  if (await readOptional(file).catch(() => null) === null) return null;
  const inside = relative(await realpath(root), await realpath(file));
  if (inside.startsWith("..") || isAbsolute(inside)) throw new PackageError([`settings: the picture ${path} is outside the package.`]);
  return readFile(file);
}

export async function readImportSettings(path: string): Promise<ImportSettings> {
  const file = await readOptional(path);
  if (!file) throw new PackageError([`The settings file is missing: ${path}. See documentation/FEATURES/content-import.md.`]);
  const parsed = importSettingsSchema.safeParse(parseJson(file, "settings"));
  if (!parsed.success) throw new PackageError(parsed.error.issues.map((issue) => `settings (${issue.path.join(".")}): ${issue.message}`));
  return parsed.data;
}
