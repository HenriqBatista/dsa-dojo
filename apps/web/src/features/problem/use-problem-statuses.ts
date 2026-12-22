'use client';

import { useEffect, useState } from 'react';
import { useMe } from '@/features/auth/use-session';
import { peekProgress, useProgressList } from './use-problem-progress';

export type Status = 'solved' | 'attempted' | null;

/**
 * Situação de cada problema, por slug. Com login vem da API (uma consulta para a lista inteira); sem
 * login, do localStorage. É `null` enquanto não se sabe (no servidor e até o progresso carregar).
 */
export function useProblemStatuses(slugs: string[]): Record<string, Status> | null {
  const me = useMe();
  const loggedIn = me.data != null;
  const list = useProgressList(loggedIn);
  const [local, setLocal] = useState<Record<string, Status> | null>(null);
  // O array é novo a cada render: o efeito depende do conteúdo dele.
  const key = slugs.join(',');

  useEffect(() => {
    if (me.isPending || loggedIn) {
      setLocal(null);
      return;
    }
    const statuses: Record<string, Status> = {};
    for (const slug of key.split(',')) {
      const progress = peekProgress(slug);
      if (!progress) statuses[slug] = null;
      else if (progress.solvedAt !== null) statuses[slug] = 'solved';
      else statuses[slug] = progress.submissions.length > 0 ? 'attempted' : null;
    }
    setLocal(statuses);
  }, [key, me.isPending, loggedIn]);

  if (!loggedIn) return local;
  if (!list.data) return null;
  const remote: Record<string, Status> = {};
  for (const slug of slugs) {
    const summary = list.data.find((item) => item.problemSlug === slug);
    remote[slug] = summary?.solved ? 'solved' : summary && summary.attempts > 0 ? 'attempted' : null;
  }
  return remote;
}
