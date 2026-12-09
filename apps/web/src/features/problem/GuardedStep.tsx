'use client';

import { Lock } from 'lucide-react';
import { type ReactNode, useState } from 'react';
import { useHold } from './use-hold';
import { formatClock } from './use-problem-progress';

type GuardedStepProps = {
  id: string;
  number: string;
  title: string;
  /** Milissegundos desde o início, quando o passo foi aberto; null se fechado. */
  openedAt: number | null;
  /** Fechado e ainda indisponível: o passo anterior precisa ser aberto antes. */
  lockedReason?: string;
  holdMs: number;
  heavy?: boolean;
  guardLabel: string;
  guardHint: string;
  onOpen: () => void;
  children: ReactNode;
};

type GuardButtonProps = {
  title: string;
  label: string;
  hint: string;
  holdMs: number;
  heavy?: boolean;
  onOpen: () => void;
};

// A tampa listrada: só sobe segurando. Soltar antes do tempo não abre nada.
export function GuardButton({ title, label, hint, holdMs, heavy = false, onOpen }: GuardButtonProps) {
  const [lifting, setLifting] = useState(false);

  const { holding, handlers } = useHold({
    duration: holdMs,
    disabled: lifting,
    onComplete: () => {
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (reduced) {
        onOpen();
        return;
      }
      setLifting(true);
      window.setTimeout(() => {
        setLifting(false);
        onOpen();
      }, 260);
    },
  });

  return (
    <div>
      <button
        type="button"
        {...handlers}
        aria-label={`${label}: ${title}. ${hint}`}
        aria-disabled={lifting}
        className={`group relative block h-12 w-full touch-none select-none overflow-hidden outline-offset-2 ${
          heavy ? 'guard-stripes-heavy' : 'guard-stripes'
        } ${lifting ? 'origin-top animate-[guard-lift_260ms_var(--ease-lift)_forwards]' : ''}`}
        style={{ ['--hold' as string]: `${holdMs}ms` }}
      >
        <span className="absolute inset-y-2 left-1/2 flex -translate-x-1/2 items-center gap-2 border border-guard-ink bg-paper px-3 font-label text-[0.8125rem] font-semibold uppercase tracking-[0.1em] whitespace-nowrap text-ink transition-transform duration-150 group-active:scale-[0.98]">
          <span>{label}</span>
          <span
            aria-hidden
            className={`absolute inset-0 bg-ink ${holding ? 'animate-[guard-arm_var(--hold)_linear_forwards]' : 'hidden'}`}
          />
          <span
            aria-hidden
            className={`absolute inset-0 flex items-center justify-center whitespace-nowrap px-3 text-paper ${
              holding ? 'animate-[guard-arm_var(--hold)_linear_forwards]' : 'hidden'
            }`}
          >
            {label}
          </span>
        </span>
      </button>
      <p className="mt-1.5 text-xs text-tone-6">{hint}</p>
    </div>
  );
}

type StepHeadingProps = {
  number: string;
  title: string;
  state: string;
  isOpen: boolean;
  as?: 'h2' | 'p';
};

// Cabeçalho de linha do checklist: número, nome, pontilhado e a resposta à direita.
export function StepHeading({ number, title, state, isOpen, as: Tag = 'h2' }: StepHeadingProps) {
  return (
    <div className="grid grid-cols-[2.25rem_1fr_auto] items-baseline gap-x-2 px-5 pt-3.5 pb-3 sm:px-6">
      <span className="font-label text-lg font-semibold tabular-nums text-tone-5">{number}</span>
      <Tag className="flex min-w-0 items-baseline gap-2">
        <span className="font-label text-[0.9375rem] font-semibold uppercase tracking-[0.06em] text-ink">{title}</span>
        <span aria-hidden className="leader h-2 min-w-6 flex-1 self-center" />
      </Tag>
      <span
        className={`font-mono text-xs tabular-nums ${isOpen ? 'text-tone-7' : 'uppercase tracking-[0.08em] text-tone-5'}`}
      >
        {isOpen && <span className="sr-only">Aberto aos </span>}
        {state}
      </span>
    </div>
  );
}

// Uma linha do checklist. Fechada, fica sob a tampa listrada.
export function GuardedStep({
  id,
  number,
  title,
  openedAt,
  lockedReason,
  holdMs,
  heavy = false,
  guardLabel,
  guardHint,
  onOpen,
  children,
}: GuardedStepProps) {
  const isOpen = openedAt !== null;
  const locked = !isOpen && lockedReason !== undefined;
  const state = isOpen ? formatClock(openedAt) : locked ? 'Travado' : 'Fechado';

  return (
    <li id={id} className="border-t border-rule">
      <StepHeading number={number} title={title} state={state} isOpen={isOpen} />

      {isOpen ? (
        <div className="motion-safe:animate-[reveal_320ms_var(--ease-lift)] px-5 pb-5 pl-[3.75rem] sm:px-6 sm:pl-[4.25rem]">
          {children}
        </div>
      ) : locked ? (
        <div className="mx-5 mb-4 ml-[3.75rem] flex h-11 items-center gap-2 border border-dashed border-tone-4 px-3 text-sm text-tone-6 sm:mx-6 sm:ml-[4.25rem]">
          <Lock aria-hidden className="size-4 shrink-0" strokeWidth={1.75} />
          {lockedReason}
        </div>
      ) : (
        <div className="mx-5 mb-4 ml-[3.75rem] sm:mx-6 sm:ml-[4.25rem]">
          <GuardButton
            title={title}
            label={guardLabel}
            hint={guardHint}
            holdMs={holdMs}
            heavy={heavy}
            onOpen={onOpen}
          />
        </div>
      )}
    </li>
  );
}
