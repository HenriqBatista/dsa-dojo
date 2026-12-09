import { EyeOff, LoaderCircle, SquareTerminal } from 'lucide-react';
import { Annunciator, type CaseStatus, statusLabels } from './Annunciator';
import { formatValue, paramNames } from './format-case';
import { describeError, type HiddenScore, type RunKind, type RunReport } from './run-report';
import type { ProblemView } from './types';
import type { RunnerPhase } from './use-runner';

type TestPanelProps = {
  problem: ProblemView;
  report: RunReport | null;
  running: RunKind | null;
  phase: RunnerPhase;
};

// Painel de anunciadores: uma lente por caso visível, o placar dos ocultos e o console embaixo.
export function TestPanel({ problem, report, running, phase }: TestPanelProps) {
  const names = paramNames(problem.meta.signature.ts);

  return (
    <section
      aria-labelledby="tests-title"
      className="flex max-h-[55%] shrink-0 flex-col border-t border-rule bg-tone-1"
    >
      <div className="flex items-center justify-between gap-4 px-4 py-2">
        <h2 id="tests-title" className="font-label text-xs font-semibold uppercase tracking-[0.12em] text-tone-6">
          Casos de teste
        </h2>
        <p className="flex items-center gap-1.5 text-xs text-tone-6">
          <EyeOff aria-hidden className="size-3.5" strokeWidth={1.75} />
          {problem.hiddenCount} casos ocultos rodam no Submeter
        </p>
      </div>

      <div className="min-h-0 overflow-y-auto">
        <ul className="grid gap-px border-y border-rule bg-tone-3 [grid-template-columns:repeat(auto-fit,minmax(13rem,1fr))]">
          {problem.visibleTests.map((test, index) => {
            const lens = report?.visible[index];
            const status: CaseStatus = running ? 'running' : (lens?.status ?? 'idle');
            return (
              <li
                // biome-ignore lint/suspicious/noArrayIndexKey: casos são fixos e ordenados
                key={index}
                className="min-w-0 bg-paper px-4 py-3"
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="font-label text-sm font-semibold uppercase tracking-[0.08em] text-ink">
                    Caso {index + 1}
                  </span>
                  <Annunciator status={status} />
                </div>
                <dl className="mt-2 space-y-0.5 font-mono text-xs leading-relaxed">
                  {test.input.map((value, argIndex) => (
                    // biome-ignore lint/suspicious/noArrayIndexKey: argumentos posicionais
                    <div key={argIndex} className="flex min-w-0 gap-1.5">
                      <dt className="shrink-0 text-tone-5">{names[argIndex] ?? `arg${argIndex + 1}`} =</dt>
                      <dd className="truncate text-tone-8">{formatValue(value)}</dd>
                    </div>
                  ))}
                  <div className="flex min-w-0 gap-1.5 border-t border-dashed border-rule pt-1">
                    <dt className="shrink-0 text-tone-5">esperado</dt>
                    <dd className="truncate text-tone-8">{formatValue(test.expected)}</dd>
                  </div>
                  {!running && lens?.status === 'fail' && (
                    <div className="flex min-w-0 gap-1.5">
                      <dt className="shrink-0 text-tone-5">obtido</dt>
                      <dd className="truncate font-semibold text-fail">{formatValue(lens.got)}</dd>
                    </div>
                  )}
                  {!running && lens?.error && (lens.status === 'error' || lens.status === 'timeout') && (
                    <div className="flex min-w-0 gap-1.5">
                      <dt className="shrink-0 text-tone-5">erro</dt>
                      <dd className="break-words font-semibold text-fail">{describeError(lens.error)}</dd>
                    </div>
                  )}
                </dl>
              </li>
            );
          })}
        </ul>

        {running === 'submit' ? (
          <HiddenStrip hiddenCount={problem.hiddenCount} />
        ) : (
          report?.hidden && <HiddenStrip hiddenCount={problem.hiddenCount} score={report.hidden} />
        )}

        <Console report={report} running={running} phase={phase} />
      </div>
    </section>
  );
}

// Dos ocultos, só o placar e o número de cada um que não passou: nunca a entrada.
function HiddenStrip({ hiddenCount, score }: { hiddenCount: number; score?: HiddenScore }) {
  const status: CaseStatus = !score ? 'running' : score.failures.length === 0 ? 'pass' : 'fail';
  return (
    <div className="border-b border-rule bg-paper px-4 py-3">
      <div className="flex items-center justify-between gap-3">
        <p className="flex items-baseline gap-3">
          <span className="font-label text-sm font-semibold uppercase tracking-[0.08em] text-ink">Ocultos</span>
          <span className="font-mono text-xs tabular-nums text-tone-6">
            {score ? `${score.passed}/${score.total} passaram` : `${hiddenCount} casos`}
          </span>
        </p>
        <Annunciator status={status} />
      </div>
      {score && score.failures.length > 0 && (
        <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 font-mono text-xs text-tone-8">
          {score.failures.map((failure) => (
            <li key={failure.number}>
              Oculto {failure.number} · <span className="font-semibold text-fail">{statusLabels[failure.status]}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function Console({
  report,
  running,
  phase,
}: {
  report: RunReport | null;
  running: RunKind | null;
  phase: RunnerPhase;
}) {
  return (
    <div className="px-4 py-3">
      <p aria-live="polite" className="sr-only">
        {running ? '' : (report?.summary ?? '')}
      </p>
      <div role="log" aria-label="Console" className="font-mono text-xs leading-relaxed text-tone-6">
        {running ? (
          <p className="flex items-center gap-2">
            <LoaderCircle aria-hidden className="size-3.5 shrink-0 motion-safe:animate-spin" strokeWidth={1.75} />
            {phase === 'loading-python' ? 'Carregando o Python (só na primeira vez)…' : 'Rodando…'}
          </p>
        ) : report ? (
          <ol className="space-y-0.5">
            {report.console.map((line, i) => (
              <li
                // biome-ignore lint/suspicious/noArrayIndexKey: linhas do console não mudam depois de prontas
                key={i}
                className={`flex min-w-0 gap-2 ${line.kind === 'header' ? 'font-semibold text-ink' : ''}`}
              >
                {line.kind === 'error' && (
                  <span className="shrink-0 font-label font-semibold uppercase tracking-[0.12em] text-tone-8">
                    erro
                  </span>
                )}
                {line.prefix && <span className="shrink-0 text-tone-5">{line.prefix} ›</span>}
                <span
                  className={`min-w-0 whitespace-pre-wrap break-words ${line.kind === 'error' ? 'text-tone-8' : ''}`}
                >
                  {line.text}
                </span>
              </li>
            ))}
          </ol>
        ) : (
          <p className="flex items-start gap-2">
            <SquareTerminal aria-hidden className="mt-px size-3.5 shrink-0" strokeWidth={1.75} />
            Rodar testa os casos visíveis (Ctrl+Enter). Submeter testa todos, inclusive os ocultos (Ctrl+Shift+Enter). O
            console do seu código aparece aqui.
          </p>
        )}
      </div>
    </div>
  );
}
