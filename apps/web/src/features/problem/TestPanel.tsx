import { Construction, EyeOff } from 'lucide-react';
import { Annunciator } from './Annunciator';
import { formatValue, paramNames } from './format-case';
import type { ProblemView } from './types';

// Painel de anunciadores: uma lente por caso visível, e o console embaixo.
export function TestPanel({ problem }: { problem: ProblemView }) {
  const names = paramNames(problem.meta.signature.ts);

  return (
    <section aria-labelledby="tests-title" className="border-t border-rule bg-tone-1">
      <div className="flex items-center justify-between gap-4 px-4 py-2">
        <h2 id="tests-title" className="font-label text-xs font-semibold uppercase tracking-[0.12em] text-tone-6">
          Casos de teste
        </h2>
        <p className="flex items-center gap-1.5 text-xs text-tone-6">
          <EyeOff aria-hidden className="size-3.5" strokeWidth={1.75} />
          {problem.hiddenCount} casos ocultos rodam no Submeter
        </p>
      </div>

      <ul className="grid gap-px border-y border-rule bg-tone-3 [grid-template-columns:repeat(auto-fit,minmax(13rem,1fr))]">
        {problem.visibleTests.map((test, index) => (
          <li
            // biome-ignore lint/suspicious/noArrayIndexKey: casos são fixos e ordenados
            key={index}
            className="min-w-0 bg-paper px-4 py-3"
          >
            <div className="flex items-center justify-between gap-3">
              <span className="font-label text-sm font-semibold uppercase tracking-[0.08em] text-ink">
                Caso {index + 1}
              </span>
              <Annunciator status="idle" />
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
            </dl>
          </li>
        ))}
      </ul>

      <div role="log" aria-label="Console" className="flex items-start gap-2 px-4 py-3 font-mono text-xs text-tone-6">
        <Construction aria-hidden className="mt-px size-3.5 shrink-0" strokeWidth={1.75} />
        <p>
          Runner em construção. Rodar e Submeter chegam com o runner da Fase 1; até lá, escreva e salve sua solução
          aqui.
        </p>
      </div>
    </section>
  );
}
