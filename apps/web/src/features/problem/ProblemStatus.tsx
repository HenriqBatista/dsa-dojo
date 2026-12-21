'use client';

import { Check, CircleDashed } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useMe } from '@/features/auth/use-session';
import { peekProgress, useProgressList } from './use-problem-progress';

type Status = 'solved' | 'attempted' | null;

// Selo da lista de problemas. Com login vem da API (uma consulta para a lista inteira); sem login,
// do localStorage. No servidor não renderiza nada.
export function ProblemStatus({ slug }: { slug: string }) {
  const me = useMe();
  const loggedIn = me.data != null;
  const list = useProgressList(loggedIn);
  const [localStatus, setLocalStatus] = useState<Status>(null);

  useEffect(() => {
    if (me.isPending || loggedIn) {
      setLocalStatus(null);
      return;
    }
    const progress = peekProgress(slug);
    if (!progress) return;
    if (progress.solvedAt !== null) setLocalStatus('solved');
    else if (progress.submissions.length > 0) setLocalStatus('attempted');
  }, [slug, me.isPending, loggedIn]);

  const summary = list.data?.find((item) => item.problemSlug === slug);
  const remoteStatus: Status = summary?.solved ? 'solved' : summary && summary.attempts > 0 ? 'attempted' : null;
  const status = loggedIn ? remoteStatus : localStatus;

  if (status === 'solved') {
    return (
      <span className="flex items-center gap-1 font-label text-xs font-semibold uppercase tracking-[0.12em] text-pass">
        <Check aria-hidden className="size-3.5" strokeWidth={2.5} />
        Resolvido
      </span>
    );
  }
  if (status === 'attempted') {
    return (
      <span className="flex items-center gap-1 font-label text-xs font-semibold uppercase tracking-[0.12em] text-tone-6">
        <CircleDashed aria-hidden className="size-3.5" strokeWidth={2} />
        Tentado
      </span>
    );
  }
  return null;
}
