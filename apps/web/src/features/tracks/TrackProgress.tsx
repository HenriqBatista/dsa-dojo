'use client';

import { useProblemStatuses } from '@/features/problem/use-problem-statuses';

// "1/5 resolvidos". Até o progresso carregar, só o total: um zero ali seria um dado inventado.
export function TrackProgress({ slugs }: { slugs: string[] }) {
  const statuses = useProblemStatuses(slugs);
  const total = slugs.length;
  const solved = statuses ? slugs.filter((slug) => statuses[slug] === 'solved').length : null;

  return (
    <span className="shrink-0 font-mono text-xs tabular-nums text-tone-6">
      {solved === null
        ? `${total} ${total === 1 ? 'problema' : 'problemas'}`
        : `${solved}/${total} ${total === 1 ? 'resolvido' : 'resolvidos'}`}
    </span>
  );
}
