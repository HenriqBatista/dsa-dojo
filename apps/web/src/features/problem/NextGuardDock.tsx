'use client';

import { useEffect, useState } from 'react';
import { GuardButton, StepHeading } from './GuardedStep';
import { STEP_HOLD_MS } from './ProcedureCard';
import type { ProblemProgress } from './use-problem-progress';

type NextGuardDockProps = {
  titles: string[];
  progress: ProblemProgress | null;
  onOpenStep: (index: number) => void;
};

// Enquanto a linha do próximo passo está fora da tela, a tampa dela fica presa no pé
// da coluna: o procedimento nunca some atrás de um enunciado longo.
export function NextGuardDock({ titles, progress, onOpenStep }: NextGuardDockProps) {
  const opened = progress?.openedSteps ?? {};
  const nextIndex = titles.findIndex((_, index) => !(index in opened));
  const [rowVisible, setRowVisible] = useState(true);

  useEffect(() => {
    if (nextIndex === -1) return;
    const row = document.getElementById(`passo-${nextIndex + 1}`);
    if (!row) return;
    const observer = new IntersectionObserver(([entry]) => setRowVisible(entry?.isIntersecting ?? true), {
      threshold: 0,
    });
    observer.observe(row);
    return () => observer.disconnect();
  }, [nextIndex]);

  if (!progress || nextIndex === -1 || rowVisible) return null;
  const title = titles[nextIndex] ?? '';

  return (
    <aside
      aria-label="Próximo passo"
      className="sticky bottom-0 z-10 border-t border-ink bg-paper pb-4 motion-safe:animate-[reveal_240ms_var(--ease-lift)]"
    >
      <StepHeading as="p" number={String(nextIndex + 1)} title={title} state="Fechado" isOpen={false} />
      <div className="mx-5 ml-[3.75rem] sm:mx-6 sm:ml-[4.25rem]">
        <GuardButton
          title={title}
          label="Segure para abrir"
          hint="Abrir um passo conta como ajuda usada."
          holdMs={STEP_HOLD_MS}
          onOpen={() => onOpenStep(nextIndex)}
        />
      </div>
    </aside>
  );
}
