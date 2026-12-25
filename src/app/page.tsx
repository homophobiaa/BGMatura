import { connection } from "next/server";

import { HomePage, type HomePageProps } from "@/features/home/components/home-page";
import { findTrialQuestion } from "@/features/home/server/trial-question";
import { listHomeWorks } from "@/features/literature/server/catalog";

/** The front door stays open without the database: the works and the question are then left out. */
async function readHomeContent(): Promise<HomePageProps> {
  try {
    const [works, question] = await Promise.all([listHomeWorks(), findTrialQuestion()]);
    return { works, question };
  } catch (error) {
    console.error("The home page could not read its works and question.", error);
    return { works: [], question: null };
  }
}

export default async function Page() {
  await connection();
  const content = await readHomeContent();
  return <>
    <HomePage {...content} />
    <p className="max-w-reading border-t border-hairline pt-8 text-caption text-muted">Платформата е в разработка. Учебните материали са работни версии и още не са проверени от учител.</p>
  </>;
}
