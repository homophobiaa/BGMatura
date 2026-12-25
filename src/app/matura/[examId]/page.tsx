import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { ExternalLink } from "lucide-react";

import { AmbientMotionToggle } from "@/components/ambient-motion-toggle";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { ExamFacts, ExamParts, isPartOfMatura } from "@/features/exams/components/exam-facts";
import { StartExamPanel } from "@/features/exams/components/start-exam-panel";
import { examCatalogPath } from "@/features/exams/exam-paths";
import {
  classificationLabels, countTasks, formatCheckedOn, formatDuration, sourceName, verificationLabels,
} from "@/features/exams/exam-presentation";
import { findPublicExam } from "@/features/exams/server/catalog";
import { FocusHeadingOnNavigation } from "@/features/learning/components/focus-heading-on-navigation";
import { WorkScene } from "@/features/scenes/components/work-scene";
import { getSiteOrigin } from "@/server/site-origin";

type Params = { params: Promise<{ examId: string }> };

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function loadExam(examId: string) {
  return uuid.test(examId) ? findPublicExam(examId) : null;
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  await connection();
  const exam = await loadExam((await params).examId);
  const origin = getSiteOrigin();
  return exam
    ? {
      title: `${exam.title} — Пробна матура`,
      description: exam.description,
      ...(origin ? { alternates: { canonical: new URL(`${examCatalogPath}/${exam.id}`, origin).toString() } } : {}),
    }
    : { title: "Матурата не е намерена", robots: { index: false } };
}

const headingId = "exam-title";

const rules = (minutes: number): readonly { readonly title: string; readonly text: string }[] => [
  { title: "Време", text: `Имаш ${formatDuration(minutes)}. Часовникът продължава да тече, ако затвориш или презаредиш страницата. Когато времето изтече, матурата се предава сама с последните запазени отговори.` },
  { title: "Ред на задачите", text: "Отговаряй в какъвто ред искаш и се връщай към всяка задача, докато не предадеш." },
  { title: "Запазване", text: "Всеки отговор се запазва сам. Ако връзката прекъсне, текстът остава на екрана и можеш да опиташ пак." },
  { title: "Предаване", text: "Накрая виждаш кои задачи са без отговор и потвърждаваш. След това отговорите не се променят." },
  { title: "Писмени задачи", text: "Те нямат автоматична оценка. След предаване получаваш насоки и критерии, по които сам да прецениш текста си." },
  { title: "Достъп", text: "Опитът се пази в този браузър 30 дни и не се отваря на друго устройство. Ако си влязъл в профила си, резултатът остава и в историята ти." },
];

export default async function ExamStartPage({ params }: Params) {
  await connection();
  const exam = await loadExam((await params).examId);
  if (!exam) notFound();

  const classification = classificationLabels[exam.classification];
  const verification = verificationLabels[exam.verification];

  return <div className="study-page space-y-10 md:space-y-14">
    <div className="exam-start full-bleed">
      <WorkScene name="wide-exam" className="exam-start-picture" />
      <div className="page-frame">
        <div className="exam-paper">
          <Breadcrumbs items={[{ label: "Пробна матура", href: examCatalogPath }, { label: exam.title }]} />
          <h1 id={headingId} tabIndex={-1}>{exam.title}</h1>
          <p className="text-muted">{classification.label} · {verification.label.toLocaleLowerCase("bg")} {exam.targetYear}{isPartOfMatura(exam) && <> · <strong className="text-ink">само част от матурата</strong></>}</p>
          <ExamFacts exam={exam} />
          <ExamParts parts={exam.parts} />
          <p>Точките са от задачите с автоматична проверка.{exam.writtenCount > 0 && ` ${countTasks(exam.writtenCount)} ${exam.writtenCount === 1 ? "е писмена и я" : "са писмени и ги"} преценяваш сам по критерии.`}</p>
          <StartExamPanel examId={exam.id} durationMinutes={exam.durationMinutes} />
        </div>
      </div>
      <div className="exam-start-pause"><AmbientMotionToggle /></div>
      <FocusHeadingOnNavigation headingId={headingId} />
    </div>

    <div className="exam-notes">
      <details>
        <summary><h2>Какво да знаеш, преди да започнеш</h2></summary>
        <dl className="grid gap-x-10 gap-y-5 md:grid-cols-2">{rules(exam.durationMinutes).map(({ title, text }) => <div key={title}>
          <dt className="font-bold text-ink">{title}</dt>
          <dd className="mt-1">{text}</dd>
        </div>)}</dl>
      </details>
      <details>
        <summary><h2>Откъде идва вариантът</h2></summary>
        <div className="max-w-reading space-y-4">
          <p className="[overflow-wrap:anywhere]">{exam.description}</p>
          <p><strong className="text-ink">{classification.label}.</strong> {classification.description}</p>
          {exam.attribution && <p className="[overflow-wrap:anywhere]">Източник: {exam.attribution}</p>}
          <p><strong className="text-ink">{verification.label}.</strong> {verification.description}</p>
          <p className="text-muted">
            Формат: матура {exam.targetYear}, {exam.session}, версия {exam.configurationVersion}
            {exam.checkedOn ? <>, сверен с източниците на {formatCheckedOn(exam.checkedOn)}</> : "."}
          </p>
          {exam.sources.length > 0 && <ul aria-label="Публични източници за формата">{exam.sources.map((source) => <li key={source}>
            <a href={source} rel="noopener noreferrer" target="_blank" className="inline-flex min-h-11 items-center gap-2 text-primary underline underline-offset-4 [overflow-wrap:anywhere]">
              {sourceName(source)}
              <ExternalLink aria-hidden="true" className="size-4 shrink-0" />
              <span className="sr-only">(отваря се в нов раздел)</span>
            </a>
          </li>)}</ul>}
        </div>
      </details>
    </div>
  </div>;
}
