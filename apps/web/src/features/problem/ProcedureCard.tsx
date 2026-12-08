'use client';

import type { ReactNode } from 'react';
import { GuardedStep } from './GuardedStep';
import { SolutionsBody } from './SolutionsBody';
import type { Lang, ProblemView, RenderedStep } from './types';
import type { ProblemProgress } from './use-problem-progress';

export const STEP_HOLD_MS = 700;
export const SOLUTION_HOLD_MS = 1500;

type ProcedureCardProps = {
  problem: ProblemView;
  statement: ReactNode;
  steps: RenderedStep[];
  progress: ProblemProgress | null;
  lang: Lang;
  onLangChange: (lang: Lang) => void;
  onOpenStep: (index: number) => void;
  onOpenSolution: () => void;
};

// O cartão de procedimento: enunciado como item 0, passos sob tampa e Soluções no fim.
export function ProcedureCard({
  problem,
  statement,
  steps,
  progress,
  lang,
  onLangChange,
  onOpenStep,
  onOpenSolution,
}: ProcedureCardProps) {
  const opened = progress?.openedSteps ?? {};
  const furniture = [
    ['Padrão', problem.patternName],
    ['Dificuldade', problem.difficultyName],
    ['Passos', String(steps.length)],
  ] as const;

  return (
    <article aria-labelledby="problem-title">
      <header className="px-5 pt-6 pb-5 sm:px-6">
        <h1
          id="problem-title"
          className="font-label text-[2.5rem] leading-none font-semibold tracking-[-0.01em] text-ink"
        >
          {problem.meta.title}
        </h1>
        <dl className="mt-5 grid grid-cols-3 border border-rule">
          {furniture.map(([label, value]) => (
            <div key={label} className="border-l border-rule px-3 py-2 first:border-l-0">
              <dt className="font-label text-[0.6875rem] font-semibold uppercase tracking-[0.12em] text-tone-5">
                {label}
              </dt>
              <dd className="mt-0.5 text-sm font-medium text-ink">{value}</dd>
            </div>
          ))}
        </dl>
      </header>

      <ol aria-label="Procedimento" className="border-b border-rule">
        <li id="passo-0" className="border-t border-rule">
          <div className="grid grid-cols-[2.25rem_1fr_auto] items-baseline gap-x-2 px-5 pt-3.5 pb-3 sm:px-6">
            <span className="font-label text-lg font-semibold tabular-nums text-tone-5">0</span>
            <h2 className="flex min-w-0 items-baseline gap-2">
              <span className="font-label text-[0.9375rem] font-semibold uppercase tracking-[0.06em] text-ink">
                Enunciado
              </span>
              <span aria-hidden className="leader h-2 min-w-6 flex-1 self-center" />
            </h2>
            <span className="font-mono text-xs uppercase tracking-[0.08em] text-tone-5">Aberto</span>
          </div>
          <div className="prose-card px-5 pb-6 pl-[3.75rem] sm:px-6 sm:pl-[4.25rem]">{statement}</div>
        </li>

        {steps.map((step, index) => {
          const previousOpen = index === 0 || index - 1 in opened;
          return (
            <GuardedStep
              // biome-ignore lint/suspicious/noArrayIndexKey: a ordem dos passos é fixa
              key={index}
              id={`passo-${index + 1}`}
              number={String(index + 1)}
              title={step.title}
              openedAt={opened[index] ?? null}
              lockedReason={previousOpen ? undefined : `Abra o passo ${index} antes deste.`}
              holdMs={STEP_HOLD_MS}
              guardLabel="Segure para abrir"
              guardHint="Abrir um passo conta como ajuda usada."
              onOpen={() => onOpenStep(index)}
            >
              <div className="prose-card">{step.body}</div>
            </GuardedStep>
          );
        })}

        <GuardedStep
          id="passo-s"
          number="S"
          title="Soluções"
          openedAt={progress?.solutionOpenedAt ?? null}
          holdMs={SOLUTION_HOLD_MS}
          heavy
          guardLabel="Segure para ver a solução"
          guardHint="Último recurso. A solução fica registrada no seu progresso."
          onOpen={onOpenSolution}
        >
          <SolutionsBody slug={problem.meta.slug} lang={lang} onLangChange={onLangChange} />
        </GuardedStep>
      </ol>
    </article>
  );
}
