'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useState } from 'react';
import { useMe } from '@/features/auth/use-session';
import { reviewQueryKey } from '@/features/review/use-review-queue';
import {
  createSubmission,
  fetchProgress,
  fetchProgressList,
  openSolutionRemote,
  openStepRemote,
  type ProgressSummary,
  startProgress,
} from './progress-api';
import {
  addSubmission,
  emptyProgress,
  type ProblemProgress,
  parseProgress,
  progressStorageKey,
  type SubmissionInput,
  withSolutionOpened,
  withStepOpened,
} from './progress-store';

export type { ProblemProgress, Submission } from './progress-store';
export { progressStorageKey };

// Duas fontes atrás da mesma interface: sem login, o localStorage (como antes da API); com login,
// a API pelo TanStack Query. O formato e as transições ficam em progress-store.ts.

/** Raiz das chaves do TanStack Query do progresso: invalidar ela recarrega tudo. */
export const progressQueryRoot = ['progress'] as const;
const progressQueryKey = (slug: string) => [...progressQueryRoot, 'problem', slug] as const;
const progressListQueryKey = [...progressQueryRoot, 'list'] as const;

type ProgressApi = {
  progress: ProblemProgress | null;
  openStep: (index: number) => void;
  openSolution: () => void;
  recordSubmission: (entry: SubmissionInput) => void;
};

function readProgress(slug: string): ProblemProgress {
  try {
    const parsed = parseProgress(JSON.parse(window.localStorage.getItem(progressStorageKey(slug)) ?? 'null'));
    if (parsed) return parsed;
  } catch {
    // Valor corrompido: recomeça.
  }
  return emptyProgress(Date.now());
}

/** Lê o progresso local sem criar nem gravar nada (para a página inicial). */
export function peekProgress(slug: string): ProblemProgress | null {
  try {
    return parseProgress(JSON.parse(window.localStorage.getItem(progressStorageKey(slug)) ?? 'null'));
  } catch {
    return null;
  }
}

function useLocalProgress(slug: string, enabled: boolean): ProgressApi {
  const [progress, setProgress] = useState<ProblemProgress | null>(null);

  useEffect(() => {
    if (!enabled) {
      setProgress(null);
      return;
    }
    const initial = readProgress(slug);
    window.localStorage.setItem(progressStorageKey(slug), JSON.stringify(initial));
    setProgress(initial);
  }, [slug, enabled]);

  const update = useCallback(
    (change: (current: ProblemProgress) => ProblemProgress) => {
      setProgress((current) => {
        if (!current) return current;
        const next = change(current);
        window.localStorage.setItem(progressStorageKey(slug), JSON.stringify(next));
        return next;
      });
    },
    [slug],
  );

  const openStep = useCallback(
    (index: number) => update((current) => withStepOpened(current, index, Date.now())),
    [update],
  );
  const openSolution = useCallback(() => update((current) => withSolutionOpened(current, Date.now())), [update]);
  const recordSubmission = useCallback(
    (entry: SubmissionInput) => update((current) => addSubmission(current, entry, Date.now())),
    [update],
  );

  return { progress, openStep, openSolution, recordSubmission };
}

type RemoteAction =
  | { kind: 'step'; index: number }
  | { kind: 'solution' }
  | { kind: 'submission'; entry: SubmissionInput };

function sendAction(slug: string, action: RemoteAction): Promise<ProblemProgress> {
  switch (action.kind) {
    case 'step':
      return openStepRemote(slug, action.index);
    case 'solution':
      return openSolutionRemote(slug);
    case 'submission':
      return createSubmission(slug, action.entry);
  }
}

/** O que a tela mostra antes de a API responder: as mesmas regras do progresso local. */
function applyOptimistic(progress: ProblemProgress, action: RemoteAction, now: number): ProblemProgress {
  switch (action.kind) {
    case 'step':
      return withStepOpened(progress, action.index, now);
    case 'solution':
      return withSolutionOpened(progress, now);
    case 'submission':
      return addSubmission(progress, action.entry, now);
  }
}

function useRemoteProgress(slug: string, enabled: boolean): ProgressApi {
  const queryClient = useQueryClient();
  const queryKey = progressQueryKey(slug);

  const query = useQuery({
    queryKey,
    // Primeira visita: começa o problema na API (o relógio parte daqui).
    queryFn: async () => (await fetchProgress(slug)) ?? (await startProgress(slug)),
    enabled,
  });

  const { mutate } = useMutation({
    mutationKey: queryKey,
    mutationFn: (action: RemoteAction) => sendAction(slug, action),
    // Uma ação por vez, na ordem em que foram disparadas: "abrir solução e submeter" tem de chegar
    // nessa ordem, senão o servidor grava a submissão sem a ajuda. O otimista continua imediato.
    scope: { id: `progress:${slug}` },
    // Abrir um passo não pode esperar a rede: a tela muda na hora e desfaz se a API falhar.
    onMutate: async (action) => {
      await queryClient.cancelQueries({ queryKey });
      const previous = queryClient.getQueryData<ProblemProgress>(queryKey);
      if (previous) queryClient.setQueryData(queryKey, applyOptimistic(previous, action, Date.now()));
      return { previous };
    },
    onError: (_error, _action, context) => {
      if (context?.previous) queryClient.setQueryData(queryKey, context.previous);
    },
    onSettled: (_data, _error, action) => {
      // Só a última ação em voo recarrega: senão uma resposta antiga apagaria o otimista de outra.
      if (queryClient.isMutating({ mutationKey: queryKey }) === 1) {
        void queryClient.invalidateQueries({ queryKey });
      }
      void queryClient.invalidateQueries({ queryKey: progressListQueryKey });
      // Um Submeter todo verde pode agendar (ou reagendar) a revisão.
      if (action.kind === 'submission') void queryClient.invalidateQueries({ queryKey: reviewQueryKey });
    },
  });

  const openStep = useCallback((index: number) => mutate({ kind: 'step', index }), [mutate]);
  const openSolution = useCallback(() => mutate({ kind: 'solution' }), [mutate]);
  const recordSubmission = useCallback((entry: SubmissionInput) => mutate({ kind: 'submission', entry }), [mutate]);

  return { progress: enabled ? (query.data ?? null) : null, openStep, openSolution, recordSubmission };
}

export function useProblemProgress(slug: string): ProgressApi {
  const me = useMe();
  // Enquanto não se sabe se há login, nenhuma das fontes carrega (evita gravar no lugar errado).
  // Se a API estiver fora do ar, `/auth/me` falha e o app segue no progresso local.
  const loggedIn = me.data != null;
  const local = useLocalProgress(slug, !me.isPending && !loggedIn);
  const remote = useRemoteProgress(slug, loggedIn);
  return loggedIn ? remote : local;
}

/**
 * Grava no cache as dicas que a API contou: o `done` do chat do tutor já traz o total, então não
 * precisa recarregar o progresso. O instrumento AJUDA acende com a mudança.
 */
export function useSetHintsUsed(slug: string): (hintsUsed: number) => void {
  const queryClient = useQueryClient();
  return useCallback(
    (hintsUsed: number) => {
      queryClient.setQueryData<ProblemProgress>(progressQueryKey(slug), (current) =>
        current ? { ...current, hintsUsed } : current,
      );
    },
    [queryClient, slug],
  );
}

/** Resumo de todos os problemas na API (um pedido só para a lista inteira). */
export function useProgressList(enabled: boolean) {
  return useQuery<ProgressSummary[]>({ queryKey: progressListQueryKey, queryFn: fetchProgressList, enabled });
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
