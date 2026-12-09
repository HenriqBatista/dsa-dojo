'use client';

import type { ProblemProgress } from './use-problem-progress';

type StepRailProps = {
  titles: string[];
  progress: ProblemProgress | null;
};

type Station = {
  id: string;
  number: string;
  label: string;
  state: 'open' | 'next' | 'locked' | 'heavy' | 'heavy-open';
};

const stateNames: Record<Station['state'], string> = {
  open: 'aberto',
  next: 'fechado, é o próximo',
  locked: 'travado',
  heavy: 'fechado',
  'heavy-open': 'aberto',
};

// Rola só a coluna do cartão, sem mexer no resto da página.
function scrollToStation(id: string) {
  const target = document.getElementById(id);
  const column = target?.closest<HTMLElement>('[data-card-column]');
  if (!target || !column) return;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const top = target.getBoundingClientRect().top - column.getBoundingClientRect().top + column.scrollTop;
  column.scrollTo({ top, behavior: reduced ? 'auto' : 'smooth' });
}

// O trilho: o procedimento inteiro sempre à vista, mesmo com o enunciado ocupando a coluna.
export function StepRail({ titles, progress }: StepRailProps) {
  const opened = progress?.openedSteps ?? {};
  const stations: Station[] = [
    { id: 'passo-0', number: '0', label: 'Enunciado', state: 'open' },
    ...titles.map((title, index): Station => {
      const isOpen = index in opened;
      const previousOpen = index === 0 || index - 1 in opened;
      return {
        id: `passo-${index + 1}`,
        number: String(index + 1),
        label: title,
        state: isOpen ? 'open' : previousOpen ? 'next' : 'locked',
      };
    }),
    {
      id: 'passo-s',
      number: 'S',
      label: 'Soluções',
      state: (progress?.solutionOpenedAt ?? null) !== null ? 'heavy-open' : 'heavy',
    },
  ];

  return (
    <nav
      aria-label="Passos do procedimento"
      className="sticky top-0 hidden h-full max-h-[calc(100dvh-3.5rem)] lg:block"
    >
      <ol className="relative flex h-full flex-col items-center gap-2.5 py-6">
        <span aria-hidden className="absolute top-6 bottom-6 left-1/2 w-px -translate-x-1/2 bg-rule" />
        {stations.map((station) => (
          <li key={station.id} className="relative">
            <button
              type="button"
              onClick={() => scrollToStation(station.id)}
              title={`${station.label} (${stateNames[station.state]})`}
              aria-label={`Ir para ${station.number === 'S' ? '' : `o passo ${station.number}, `}${station.label}: ${stateNames[station.state]}`}
              className={`flex size-7 items-center justify-center font-label text-xs font-bold tabular-nums transition-transform duration-150 hover:scale-110 ${
                station.state === 'open'
                  ? 'bg-ink text-paper'
                  : station.state === 'heavy-open'
                    ? 'bg-guard-heavy text-paper'
                    : station.state === 'next'
                      ? 'guard-stripes'
                      : station.state === 'heavy'
                        ? 'guard-stripes-heavy'
                        : 'border border-dashed border-tone-4 bg-paper text-tone-5'
              }`}
            >
              {station.state === 'next' || station.state === 'heavy' ? (
                <span className="flex size-4 items-center justify-center bg-paper text-ink">{station.number}</span>
              ) : (
                station.number
              )}
            </button>
          </li>
        ))}
      </ol>
    </nav>
  );
}
