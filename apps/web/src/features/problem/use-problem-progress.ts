'use client';

import { useCallback, useEffect, useState } from 'react';

// Progresso local (localStorage) até a API existir. Guarda quando cada passo
// foi aberto, em milissegundos desde a primeira visita ao problema.
export type ProblemProgress = {
  startedAt: number;
  openedSteps: Record<number, number>;
  solutionOpenedAt: number | null;
};

const storageKey = (slug: string) => `dsa-dojo:progress:${slug}`;

function isProgress(value: unknown): value is ProblemProgress {
  if (typeof value !== 'object' || value === null) return false;
  const record = value as Record<string, unknown>;
  return (
    typeof record.startedAt === 'number' &&
    typeof record.openedSteps === 'object' &&
    record.openedSteps !== null &&
    (record.solutionOpenedAt === null || typeof record.solutionOpenedAt === 'number')
  );
}

function readProgress(slug: string): ProblemProgress {
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(storageKey(slug)) ?? 'null');
    if (isProgress(parsed)) return parsed;
  } catch {
    // Valor corrompido: recomeça.
  }
  return { startedAt: Date.now(), openedSteps: {}, solutionOpenedAt: null };
}

export function useProblemProgress(slug: string) {
  const [progress, setProgress] = useState<ProblemProgress | null>(null);

  useEffect(() => {
    const initial = readProgress(slug);
    window.localStorage.setItem(storageKey(slug), JSON.stringify(initial));
    setProgress(initial);
  }, [slug]);

  const update = useCallback(
    (change: (current: ProblemProgress) => ProblemProgress) => {
      setProgress((current) => {
        if (!current) return current;
        const next = change(current);
        window.localStorage.setItem(storageKey(slug), JSON.stringify(next));
        return next;
      });
    },
    [slug],
  );

  const openStep = useCallback(
    (index: number) =>
      update((current) =>
        index in current.openedSteps
          ? current
          : { ...current, openedSteps: { ...current.openedSteps, [index]: Date.now() - current.startedAt } },
      ),
    [update],
  );

  const openSolution = useCallback(
    () =>
      update((current) =>
        current.solutionOpenedAt !== null ? current : { ...current, solutionOpenedAt: Date.now() - current.startedAt },
      ),
    [update],
  );

  return { progress, openStep, openSolution };
}

export function useElapsed(startedAt: number | null): number {
  // O relógio só começa no cliente: no prerender não existe "agora".
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  return startedAt === null || now === null ? 0 : Math.max(0, now - startedAt);
}

export function formatClock(ms: number): string {
  const totalSeconds = Math.floor(ms / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const mm = hours > 0 ? String(minutes).padStart(2, '0') : String(minutes);
  const clock = `${mm}:${String(seconds).padStart(2, '0')}`;
  return hours > 0 ? `${hours}:${clock}` : clock;
}
