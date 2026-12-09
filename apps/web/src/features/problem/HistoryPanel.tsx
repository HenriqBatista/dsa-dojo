'use client';

import { ChevronRight, History, Upload } from 'lucide-react';
import { useState } from 'react';
import { Annunciator, type CaseStatus } from './Annunciator';
import type { Submission } from './progress-store';
import { type Lang, langNames } from './types';
import { useHold } from './use-hold';
import { formatClock } from './use-problem-progress';

type HistoryPanelProps = {
  submissions: Submission[];
  totalSteps: number;
  onLoad: (lang: Lang, code: string) => void;
};

/** A lente de uma tentativa, no mesmo vocabulário dos casos. */
export function submissionStatus(submission: Submission): CaseStatus {
  if (submission.status === 'compile-error') return 'error';
  if (submission.status === 'timeout') return 'timeout';
  return submission.passed === submission.total ? 'pass' : 'fail';
}

const dateFormat = new Intl.DateTimeFormat('pt-BR', {
  day: '2-digit',
  month: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
});

// Histórico de submissões: a mais recente primeiro; cada linha abre o código daquela tentativa.
export function HistoryPanel({ submissions, totalSteps, onLoad }: HistoryPanelProps) {
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  if (submissions.length === 0) {
    return (
      <p className="flex items-start gap-2 px-4 py-3 text-xs text-tone-6">
        <History aria-hidden className="mt-px size-3.5 shrink-0" strokeWidth={1.75} />
        Nenhuma submissão ainda. Submeter (Ctrl+Shift+Enter) testa todos os casos e grava a tentativa aqui.
      </p>
    );
  }

  const ordered = submissions.map((submission, index) => ({ submission, number: index + 1 })).reverse();

  return (
    <ol className="border-b border-rule">
      {ordered.map(({ submission, number }) => {
        const open = openIndex === number;
        const panelId = `attempt-${number}`;
        return (
          <li key={`${number}:${submission.submittedAt}`} className="border-t border-rule bg-paper first:border-t-0">
            <button
              type="button"
              aria-expanded={open}
              aria-controls={panelId}
              onClick={() => setOpenIndex(open ? null : number)}
              className="grid w-full grid-cols-[1rem_2.5rem_1fr_auto] items-center gap-x-2 px-4 py-2 text-left hover:bg-tone-1 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ink"
            >
              <ChevronRight
                aria-hidden
                className={`size-3.5 text-tone-5 transition-transform ${open ? 'rotate-90' : ''}`}
                strokeWidth={2}
              />
              <span className="font-label text-sm font-semibold tabular-nums text-tone-5">#{number}</span>
              <span className="flex min-w-0 flex-wrap items-baseline gap-x-3 gap-y-0.5 font-mono text-xs tabular-nums text-tone-6">
                <span className="text-tone-8">{dateFormat.format(submission.submittedAt).replace(',', '')}</span>
                <span title="Tempo desde o início do problema">{formatClock(submission.at)}</span>
                <span className="font-label font-semibold uppercase tracking-[0.08em] text-ink">
                  {langNames[submission.lang]}
                </span>
                <span className="text-tone-8">
                  {submission.status === 'compile-error'
                    ? 'erro de compilação'
                    : `${submission.passed}/${submission.total} passaram`}
                </span>
                <span>
                  {submission.openedSteps}/{totalSteps} passos
                  {submission.solutionOpened && <span className="text-guard-heavy"> + solução</span>}
                </span>
              </span>
              <Annunciator status={submissionStatus(submission)} />
            </button>
            {open && (
              <div id={panelId} className="border-t border-dashed border-rule px-4 pt-2 pb-3">
                <pre className="max-h-64 overflow-auto border border-rule bg-tone-1 p-3 font-mono text-xs leading-relaxed text-ink">
                  <code>{submission.code}</code>
                </pre>
                <LoadButton
                  number={number}
                  langName={langNames[submission.lang]}
                  onLoad={() => onLoad(submission.lang, submission.code)}
                />
              </div>
            )}
          </li>
        );
      })}
    </ol>
  );
}

// Carregar substitui o código atual: o mesmo gesto do "restaurar", segurar para confirmar.
function LoadButton({ number, langName, onLoad }: { number: number; langName: string; onLoad: () => void }) {
  const { holding, handlers } = useHold({ duration: 700, onComplete: onLoad });
  const label = 'Segure para carregar no editor';
  return (
    <button
      type="button"
      {...handlers}
      title={`Segure para pôr o código da tentativa #${number} no editor de ${langName}. O código atual de ${langName} será substituído.`}
      aria-label={`Segure para carregar a tentativa #${number} no editor de ${langName}. O código atual será substituído.`}
      className="relative mt-2 flex h-9 touch-none select-none items-center gap-1.5 overflow-hidden border border-tone-3 bg-paper px-3 font-label text-sm font-semibold uppercase tracking-[0.08em] text-ink hover:bg-tone-1"
      style={{ ['--hold' as string]: '700ms' }}
    >
      <Upload aria-hidden className="size-3.5" strokeWidth={2} />
      {label}
      <span
        aria-hidden
        className={`absolute inset-0 flex items-center justify-center gap-1.5 bg-ink text-paper ${
          holding ? 'animate-[guard-arm_var(--hold)_linear_forwards]' : 'hidden'
        }`}
      >
        <Upload className="size-3.5" strokeWidth={2} />
        {label}
      </span>
    </button>
  );
}
