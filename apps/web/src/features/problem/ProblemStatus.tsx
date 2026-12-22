'use client';

import { Check, CircleDashed } from 'lucide-react';
import { useProblemStatuses } from './use-problem-statuses';

// Selo da lista de problemas. Até o progresso carregar (e no servidor), não renderiza nada.
export function ProblemStatus({ slug }: { slug: string }) {
  const status = useProblemStatuses([slug])?.[slug] ?? null;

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
