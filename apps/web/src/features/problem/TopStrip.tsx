'use client';

import type { PatternSlug } from '@dsa-dojo/content';
import { Check, ChevronRight, LoaderCircle, MessageCircleQuestionMark, Play, Send } from 'lucide-react';
import Link from 'next/link';
import { type ReactNode, useState } from 'react';
import { ThemeToggle } from '@/components/ThemeToggle';
import { SessionCell } from '@/features/auth/SessionCell';
import { TUTOR_DRAWER_ID } from '@/features/tutor/TutorDrawer';
import type { RunKind } from './run-report';
import { formatClock, useElapsed } from './use-problem-progress';
import type { RunnerPhase } from './use-runner';

type TopStripProps = {
  pattern: PatternSlug;
  patternName: string;
  title: string;
  startedAt: number | null;
  openedSteps: number;
  totalSteps: number;
  solutionOpened: boolean;
  /** Dicas pedidas ao tutor (só com login). */
  hintsUsed: number;
  attempts: number;
  solved: boolean;
  phase: RunnerPhase;
  running: RunKind | null;
  onRun: () => void;
  onSubmit: () => void;
  tutorOpen: boolean;
  onToggleTutor: () => void;
};

function Instrument({ label, children, pulseKey }: { label: string; children: ReactNode; pulseKey?: string }) {
  // Quando o valor muda (um passo acabou de abrir), a célula acende uma vez e apaga.
  const [pulse, setPulse] = useState<string | undefined>(undefined);
  const [last, setLast] = useState(pulseKey);
  if (pulseKey !== last) {
    setLast(pulseKey);
    if (last !== undefined) setPulse(pulseKey);
  }
  return (
    <div
      key={pulse}
      className={`flex flex-col justify-center border-l border-rule px-4 ${
        pulse ? 'motion-safe:animate-[acknowledge_1100ms_ease-out]' : ''
      }`}
    >
      <span className="font-label text-[0.625rem] font-semibold uppercase tracking-[0.14em] text-tone-5">{label}</span>
      <span className="font-mono text-sm tabular-nums text-ink">{children}</span>
    </div>
  );
}

// Faixa do topo: identificação do cartão, instrumentos (tempo e ajuda) e os comandos.
export function TopStrip({
  pattern,
  patternName,
  title,
  startedAt,
  openedSteps,
  totalSteps,
  solutionOpened,
  hintsUsed,
  attempts,
  solved,
  phase,
  running,
  onRun,
  onSubmit,
  tutorOpen,
  onToggleTutor,
}: TopStripProps) {
  const elapsed = useElapsed(startedAt);

  return (
    <header className="sticky top-0 z-20 flex h-14 shrink-0 items-stretch border-b border-rule bg-paper">
      <Link
        href="/"
        className="flex items-center px-5 font-label text-[0.9375rem] font-bold uppercase tracking-[0.16em] text-ink sm:px-6"
      >
        DSA Dojo
      </Link>
      <nav
        aria-label="Localização"
        className="hidden min-w-0 items-center gap-1.5 border-l border-rule pl-4 text-sm text-tone-6 md:flex"
      >
        <Link href={`/tracks/${pattern}`} className="truncate hover:text-ink hover:underline">
          {patternName}
        </Link>
        <ChevronRight aria-hidden className="size-3.5 shrink-0 text-tone-4" strokeWidth={2} />
        <span aria-current="page" className="truncate font-medium text-ink">
          {title}
        </span>
      </nav>

      <div className="ml-auto flex items-stretch">
        <Instrument label="Tempo">{startedAt === null ? '–:––' : formatClock(elapsed)}</Instrument>
        <Instrument
          label="Ajuda"
          pulseKey={startedAt === null ? undefined : `${openedSteps}:${solutionOpened ? 1 : 0}:${hintsUsed}`}
        >
          <span aria-live="polite">
            {openedSteps}/{totalSteps}
            <span className="sr-only"> passos abertos</span>
            {solutionOpened && <span className="ml-1.5 text-guard-heavy">+ solução</span>}
            {hintsUsed > 0 && (
              <span className="ml-1.5 text-tone-6">
                · {hintsUsed} {hintsUsed === 1 ? 'dica' : 'dicas'}
                <span className="sr-only"> do tutor</span>
              </span>
            )}
          </span>
        </Instrument>
        <Instrument label="Estado" pulseKey={startedAt === null ? undefined : solved ? 'solved' : 'open'}>
          <span aria-live="polite" className="flex items-center gap-1">
            {solved ? (
              <>
                <Check aria-hidden className="size-3.5 text-pass" strokeWidth={2.5} />
                <span className="font-label text-xs font-semibold uppercase tracking-[0.12em] text-pass">
                  Resolvido
                </span>
              </>
            ) : attempts === 0 ? (
              <>
                <span aria-hidden>–</span>
                <span className="sr-only">Nenhuma submissão</span>
              </>
            ) : (
              `${attempts} ${attempts === 1 ? 'tentativa' : 'tentativas'}`
            )}
          </span>
        </Instrument>
        <div className="hidden items-center gap-2 border-l border-rule px-4 lg:flex">
          <CommandButton
            label="Rodar"
            Icon={Play}
            title="Rodar os casos visíveis (Ctrl+Enter)"
            busy={running === 'run'}
            blocked={running !== null}
            phase={phase}
            onClick={onRun}
            className="border border-tone-3 text-ink hover:bg-tone-1"
          />
          <CommandButton
            label="Submeter"
            Icon={Send}
            title="Submeter: testar todos os casos, inclusive os ocultos (Ctrl+Shift+Enter)"
            busy={running === 'submit'}
            blocked={running !== null}
            phase={phase}
            onClick={onSubmit}
            className="bg-ink text-paper hover:bg-tone-7"
          />
        </div>
        <button
          type="button"
          onClick={onToggleTutor}
          aria-expanded={tutorOpen}
          aria-controls={TUTOR_DRAWER_ID}
          aria-label="Tutor"
          title={tutorOpen ? 'Fechar o tutor (Ctrl+I)' : 'Abrir o tutor (Ctrl+I)'}
          className={`flex shrink-0 items-center gap-1.5 border-l border-rule px-4 font-label text-sm font-semibold uppercase tracking-[0.08em] ${
            tutorOpen ? 'bg-ink text-paper' : 'text-tone-6 hover:bg-tone-1 hover:text-ink'
          }`}
        >
          <MessageCircleQuestionMark aria-hidden className="size-4" strokeWidth={1.75} />
          <span className="hidden sm:inline">Tutor</span>
        </button>
        {/* No celular a faixa já está cheia com os instrumentos; a sessão fica na página inicial. */}
        <div className="hidden items-stretch md:flex">
          <SessionCell />
        </div>
        <ThemeToggle />
      </div>
    </header>
  );
}

type CommandButtonProps = {
  label: string;
  Icon: typeof Play;
  title: string;
  /** Este comando está executando. */
  busy: boolean;
  /** Algum comando está executando: os dois ficam bloqueados. */
  blocked: boolean;
  phase: RunnerPhase;
  onClick: () => void;
  className: string;
};

// Comando de painel. Enquanto executa, mostra o spinner e fica bloqueado (aria-disabled, sem sumir do foco).
function CommandButton({ label, Icon, title, busy, blocked, phase, onClick, className }: CommandButtonProps) {
  const busyLabel = phase === 'loading-python' ? 'Carregando Python…' : 'Rodando…';
  return (
    <button
      type="button"
      title={title}
      aria-disabled={blocked}
      aria-busy={busy}
      onClick={() => {
        if (!blocked) onClick();
      }}
      className={`flex h-9 items-center gap-1.5 px-3 font-label text-sm font-semibold uppercase tracking-[0.08em] ${
        blocked ? 'cursor-not-allowed' : ''
      } ${blocked && !busy ? 'opacity-60' : ''} ${className}`}
    >
      {busy ? (
        <LoaderCircle aria-hidden className="size-3.5 motion-safe:animate-spin" strokeWidth={1.75} />
      ) : (
        <Icon aria-hidden className="size-3.5" strokeWidth={2} />
      )}
      {busy ? busyLabel : label}
    </button>
  );
}
