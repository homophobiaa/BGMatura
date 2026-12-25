import "server-only";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";
import { formatImportReport, formatNotes } from "../report";
import { importPackage } from "./import-package";
import { publishApproved } from "./publish-approved";
import { readImportSettings, readPackageFolder, readPackageImage } from "./read-package-folder";

export interface ImportCommand {
  sourceKey: string; folder: string; settingsPath: string; databaseUrl: string; dryRun: boolean; publish: boolean;
}

/** The whole command after its options are checked. Returns the text to print, which never contains question text. */
export async function runImport({ sourceKey, folder, settingsPath, databaseUrl, dryRun, publish }: ImportCommand): Promise<string> {
  const settings = await readImportSettings(settingsPath);
  const content = await readPackageFolder(folder);
  const database = new PrismaClient({ adapter: new PrismaPg({ connectionString: databaseUrl }) });
  const summary = `Package: ${content.questions.length} questions (${content.questions.filter(({ active }) => active).length} approved), ` +
    `${content.works.length} works, ${Object.keys(content.modules).length} exam modules (checked, not imported).`;
  try {
    if (!publish) {
      const report = await importPackage({ sourceKey, package: content, settings, readImage: (path) => readPackageImage(folder, path) }, database, { dryRun });
      return [summary, formatImportReport(report), dryRun ? "Dry run: nothing was written." : "Imported. New records are drafts."].join("\n\n");
    }
    const report = await publishApproved({ sourceKey, package: content, settings }, database, { dryRun });
    const counts = `${dryRun ? "Would publish" : "Published"}: ${report.published.length} questions and ${report.publishedPassages.length} reading texts. ` +
      `Already published: ${report.alreadyPublished.length} questions.`;
    return [summary, counts, formatNotes(report.notes), dryRun ? "Dry run: nothing was written." : ""].filter(Boolean).join("\n\n");
  } finally {
    await database.$disconnect();
  }
}
