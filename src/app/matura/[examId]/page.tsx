import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Clock, ExternalLink, ListChecks, PenLine, Target } from "lucide-react";

import { Breadcrumbs } from "@/components/breadcrumbs";
import { revealOnEnter } from "@/features/exams/components/reveal";
import { StartExamPanel } from "@/features/exams/components/start-exam-panel";
import { examCatalogPath } from "@/features/exams/exam-paths";
import {
  classificationLabels, countPoints, countTasks, formatCheckedOn, formatDuration, verificationLabels,
} from "@/features/exams/exam-presentation";
import { findPublicExam } from "@/features/exams/server/catalog";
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
      title: `${exam.title} — Пробна матура — BG Matura`,
      description: exam.description,
      ...(origin ? { alternates: { canonical: new URL(`${examCatalogPath}/${exam.id}`, origin).toString() } } : {}),
    }
    : { title: "Матурата не е намерена — BG Matura", robots: { index: false } };
}

const rules = [
  { title: "Време", text: (minutes: number) => `Имаш ${formatDuration(minutes)}. Часовникът е на сървъра: продължава да тече, ако затвориш или презаредиш страницата, и при изтичане матурата се предава сама с последните запазени отговори.` },
  { title: "Движение между задачите", text: () => "Отговаряй в произволен ред. Номерата горе показват кои задачи имат отговор, и можеш да се върнеш към всяка, докато не предадеш." },
  { title: "Запазване", text: () => "Всеки отговор се запазва автоматично след кратка пауза. Ще виждаш дали е записан. Ако връзката прекъсне, текстът остава на екрана и можеш да опиташ пак." },
  { title: "Предаване", text: () => "Накрая ще видиш кои задачи са без отговор и ще потвърдиш изрично. След предаване отговорите не могат да се променят." },
  { title: "Писмени задачи", text: () => "Писмените отговори нямат автоматична оценка. След предаване ще получиш насоки и критерии, по които сам да прецениш текста си." },
  { title: "Достъп", text: () => "Опитът е свързан с този браузър за 30 дни. Връзката към него не работи на друго устройство. Ако си влязъл в профила си, резултатът остава и в историята ти." },
];

export default async function ExamStartPage({ params }: Params) {
  await connection();
  const exam = await loadExam((await params).examId);
  if (!exam) notFound();

  const classification = classificationLabels[exam.classification];
  const verification = verificationLabels[exam.verification];

  return (
    <div className="space-y-10 md:space-y-12">
      <Breadcrumbs items={[{ label: "Пробна матура", href: examCatalogPath }, { label: exam.title }]} />

      {/* On phones the summary and start action follow the heading; on wide screens they stay beside the instructions. */}
      <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start lg:gap-x-12">
          <header className="min-w-0 space-y-4 lg:col-start-1">
            <div className="flex flex-wrap gap-2">
              <span className="rounded-pill bg-surface-card px-3 py-1 text-label text-ink">{classification.label}</span>
              <span className="rounded-pill bg-surface-card px-3 py-1 text-label text-ink">{verification.label}</span>
              <span className="rounded-pill bg-surface-card px-3 py-1 text-label text-ink">Матура {exam.targetYear}</span>
            </div>
            <h1 className="text-display-xl">{exam.title}</h1>
            <p className="max-w-reading text-body-lg [overflow-wrap:anywhere]">{exam.description}</p>
          </header>

          <aside aria-labelledby="start-heading" className="space-y-6 rounded-lg bg-surface-card p-4 md:p-6 lg:sticky lg:top-6 lg:col-start-2 lg:row-span-3 lg:row-start-1">
            <h2 id="start-heading" className="text-title">Вариантът накратко</h2>
            <dl className="grid grid-cols-2 gap-4">
              <Fact icon={<Clock aria-hidden="true" />} term="Време" value={formatDuration(exam.durationMinutes)} />
              <Fact icon={<ListChecks aria-hidden="true" />} term="Задачи" value={countTasks(exam.questionCount)} />
              <Fact icon={<Target aria-hidden="true" />} term="Автоматични точки" value={countPoints(exam.objectiveMaximumPoints)} />
              <Fact icon={<PenLine aria-hidden="true" />} term="За самооценка" value={exam.writtenCount === 0 ? "няма" : countTasks(exam.writtenCount)} />
            </dl>
            <StartExamPanel examId={exam.id} durationMinutes={exam.durationMinutes} />
            <p className="text-caption text-muted">Без регистрация. Отговорите не се виждат от никой друг.</p>
            <Link href={examCatalogPath} className="inline-flex min-h-11 items-center text-primary underline underline-offset-4">Всички варианти</Link>
          </aside>

          <section aria-labelledby="before-start" className="min-w-0 space-y-6 lg:col-start-1">
            <h2 id="before-start">Преди да започнеш</h2>
            <ol className="grid gap-4 md:grid-cols-2">
              {rules.map((rule, index) => (
                <li key={rule.title} className={`space-y-2 rounded-lg bg-surface-soft p-4 md:p-6 ${revealOnEnter}`} style={{ transitionDelay: `${Math.min(index * 40, 400)}ms` }}>
                  <p className="flex items-baseline gap-3 text-title text-ink">
                    <span aria-hidden="true" className="font-serif text-display-md text-coral-decorative">{index + 1}</span>
                    {rule.title}
                  </p>
                  <p>{rule.text(exam.durationMinutes)}</p>
                </li>
              ))}
            </ol>
          </section>

          <section aria-labelledby="provenance" className="min-w-0 space-y-4 lg:col-start-1">
            <h2 id="provenance">Откъде идва вариантът</h2>
            <div className="max-w-reading space-y-4">
              <p><span className="font-medium text-ink">{classification.label}.</span> {classification.description}</p>
              {exam.attribution && <p><span className="text-muted">Източник: </span><span className="[overflow-wrap:anywhere]">{exam.attribution}</span></p>}
              <p><span className="font-medium text-ink">{verification.label}.</span> {verification.description}</p>
              <p className="text-caption text-muted">
                Формат: матура {exam.targetYear}, {exam.session}, версия {exam.configurationVersion}
                {exam.checkedOn ? <>, проверен на {formatCheckedOn(exam.checkedOn)}</> : null}.
              </p>
              {exam.sources.length > 0 && (
                <ul aria-label="Публични източници за формата" className="space-y-1">
                  {exam.sources.map((source) => (
                    <li key={source}>
                      <a href={source} rel="noopener noreferrer" target="_blank" className="inline-flex min-h-11 items-center gap-2 text-primary underline underline-offset-4 [overflow-wrap:anywhere]">
                        {new URL(source).hostname}
                        <ExternalLink aria-hidden="true" className="size-4 shrink-0" />
                        <span className="sr-only">(отваря се в нов раздел)</span>
                      </a>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>

      </div>
    </div>
  );
}

function Fact({ icon, term, value }: { icon: React.ReactNode; term: string; value: string }) {
  return (
    <div className="space-y-1">
      <dt className="flex items-center gap-2 text-caption text-muted [&_svg]:size-4 [&_svg]:text-primary">{icon}{term}</dt>
      <dd className="font-serif text-display-md text-ink">{value}</dd>
    </div>
  );
}
