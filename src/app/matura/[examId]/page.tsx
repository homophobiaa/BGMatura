import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { ArrowLeftRight, Clock, ExternalLink, ListChecks, PenLine, Save, Send, ShieldCheck, Target, type LucideIcon } from "lucide-react";

import { Breadcrumbs } from "@/components/breadcrumbs";
import { DurationDial } from "@/features/exams/components/duration-dial";
import { revealOnEnter } from "@/features/exams/components/reveal";
import { StartExamPanel } from "@/features/exams/components/start-exam-panel";
import { examCatalogPath } from "@/features/exams/exam-paths";
import {
  classificationLabels, countPoints, countTasks, formatCheckedOn, formatDuration, sourceName, verificationLabels,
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

const rules: readonly { title: string; Icon: LucideIcon; text: (minutes: number) => string }[] = [
  { title: "Време", Icon: Clock, text: (minutes: number) => `Имаш ${formatDuration(minutes)}. Часовникът е на сървъра: продължава да тече, ако затвориш или презаредиш страницата, и при изтичане матурата се предава сама с последните запазени отговори.` },
  { title: "Движение между задачите", Icon: ArrowLeftRight, text: () => "Отговаряй в произволен ред. Номерата горе показват кои задачи имат отговор, и можеш да се върнеш към всяка, докато не предадеш." },
  { title: "Запазване", Icon: Save, text: () => "Всеки отговор се запазва автоматично след кратка пауза. Ще виждаш дали е записан. Ако връзката прекъсне, текстът остава на екрана и можеш да опиташ пак." },
  { title: "Предаване", Icon: Send, text: () => "Накрая ще видиш кои задачи са без отговор и ще потвърдиш изрично. След предаване отговорите не могат да се променят." },
  { title: "Писмени задачи", Icon: PenLine, text: () => "Писмените отговори нямат автоматична оценка. След предаване ще получиш насоки и критерии, по които сам да прецениш текста си." },
  { title: "Достъп", Icon: ShieldCheck, text: () => "Опитът е свързан с този браузър за 30 дни. Връзката към него не работи на друго устройство. Ако си влязъл в профила си, резултатът остава и в историята ти." },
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
          <header className="hero-panel min-w-0 space-y-4 p-6 md:p-8 lg:col-start-1">
            <div className="flex flex-wrap gap-2">
              <span className="rounded-pill bg-canvas px-3 py-1 text-label text-ink">{classification.label}</span>
              <span className="rounded-pill bg-canvas px-3 py-1 text-label text-ink">{verification.label}</span>
              <span className="rounded-pill bg-canvas px-3 py-1 text-label text-ink">Матура {exam.targetYear}</span>
            </div>
            <h1 className="text-display-xl">{exam.title}</h1>
            <p className="max-w-reading text-body-lg [overflow-wrap:anywhere]">{exam.description}</p>
          </header>

          <aside aria-labelledby="start-heading" className="space-y-6 rounded-[1.25rem] border border-hairline bg-surface-card p-4 md:p-6 lg:sticky lg:top-[calc(var(--site-header-height)+1.5rem)] lg:col-start-2 lg:row-span-3 lg:row-start-1">
            <div className="flex items-center gap-4">
              <DurationDial minutes={exam.durationMinutes} className="size-24">
                <Clock aria-hidden="true" className="size-6 text-primary" />
              </DurationDial>
              <div className="space-y-1">
                <h2 id="start-heading" className="text-title">Вариантът накратко</h2>
                <p className="text-caption text-muted">Часовникът тръгва, когато потвърдиш началото.</p>
              </div>
            </div>
            <dl className="grid grid-cols-2 gap-4">
              <Fact icon={<Clock aria-hidden="true" />} term="Време" value={formatDuration(exam.durationMinutes)} />
              <Fact icon={<ListChecks aria-hidden="true" />} term="Задачи" value={countTasks(exam.questionCount)} />
              <Fact icon={<Target aria-hidden="true" />} term="Автоматични точки" value={countPoints(exam.objectiveMaximumPoints)} />
              <Fact icon={<PenLine aria-hidden="true" />} term="За самооценка" value={exam.writtenCount === 0 ? "няма" : countTasks(exam.writtenCount)} />
            </dl>
            <TaskMix objective={exam.questionCount - exam.writtenCount} written={exam.writtenCount} />
            <StartExamPanel examId={exam.id} durationMinutes={exam.durationMinutes} />
            <p className="text-caption text-muted">Без регистрация. Отговорите не се виждат от никой друг.</p>
            <Link href={examCatalogPath} className="inline-flex min-h-11 items-center text-primary underline underline-offset-4">Всички варианти</Link>
          </aside>

          <section aria-labelledby="before-start" className="min-w-0 space-y-6 lg:col-start-1">
            <h2 id="before-start">Преди да започнеш</h2>
            <ol className="grid gap-4 md:grid-cols-2">
              {rules.map((rule, index) => (
                <li key={rule.title} className={`space-y-3 rounded-lg border border-hairline bg-canvas p-4 md:p-6 ${revealOnEnter}`} style={{ transitionDelay: `${Math.min(index * 40, 400)}ms` }}>
                  <p className="flex items-center gap-3 text-title text-ink">
                    <span aria-hidden="true" className="icon-badge bg-surface-card"><rule.Icon /></span>
                    <span><span aria-hidden="true" className="mr-2 font-serif text-coral-decorative">{index + 1}</span>{rule.title}</span>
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
                {exam.checkedOn ? <>, сверен с източниците на {formatCheckedOn(exam.checkedOn)}</> : "."}
              </p>
              {exam.sources.length > 0 && (
                <ul aria-label="Публични източници за формата" className="space-y-1">
                  {exam.sources.map((source) => (
                    <li key={source}>
                      <a href={source} rel="noopener noreferrer" target="_blank" className="inline-flex min-h-11 items-center gap-2 text-primary underline underline-offset-4 [overflow-wrap:anywhere]">
                        {sourceName(source)}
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

/**
 * How the tasks split between automatic points and self-review, as one bar. The counts are also written
 * out beside it, so the bar is only a picture of them.
 */
function TaskMix({ objective, written }: { objective: number; written: number }) {
  const total = objective + written;
  if (total === 0) return null;
  return (
    <div className="space-y-2">
      <div aria-hidden="true" className="flex h-2 gap-1 overflow-clip rounded-pill">
        {objective > 0 && <span className="rounded-pill bg-primary" style={{ flexGrow: objective }} />}
        {written > 0 && <span className="rounded-pill bg-coral-decorative" style={{ flexGrow: written }} />}
      </div>
      <p className="flex flex-wrap gap-x-4 gap-y-1 text-caption text-muted">
        <span className="inline-flex items-center gap-2"><span aria-hidden="true" className="size-2.5 rounded-pill bg-primary" />{countTasks(objective)} с точки</span>
        {written > 0 && <span className="inline-flex items-center gap-2"><span aria-hidden="true" className="size-2.5 rounded-pill bg-coral-decorative" />{countTasks(written)} за самооценка</span>}
      </p>
    </div>
  );
}
