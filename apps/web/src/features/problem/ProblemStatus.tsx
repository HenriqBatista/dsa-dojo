'use client';

import { Check, CircleDashed } from 'lucide-react';
import { useEffect, useState } from 'react';
import { peekProgress } from './use-problem-progress';

type Status = 'solved' | 'attempted' | null;

// Selo da lista de problemas. O progresso vive no navegador: no servidor não renderiza nada.
export function ProblemStatus({ slug }: { slug: string }) {
  const [status, setStatus] = useState<Status>(null);

  useEffect(() => {
    const progress = peekProgress(slug);
    if (!progress) return;
    if (progress.solvedAt !== null) setStatus('solved');
    else if (progress.submissions.length > 0) setStatus('attempted');
  }, [slug]);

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
