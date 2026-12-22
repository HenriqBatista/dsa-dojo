import { difficultyNames } from '@dsa-dojo/content';
import { ChevronRight } from 'lucide-react';
import Link from 'next/link';
import { ProblemStatus } from '@/features/problem/ProblemStatus';
import type { TrackProblem } from './tracks';

// Os problemas de uma trilha como linhas de checklist. O número é a posição na trilha.
export function ProblemList({ problems, label }: { problems: TrackProblem[]; label: string }) {
  return (
    <ol className="border-b border-rule" aria-label={label}>
      {problems.map((problem, index) => (
        <li key={problem.slug} className="border-t border-rule">
          <Link
            href={`/problems/${problem.slug}`}
            className="group grid grid-cols-[2.25rem_1fr_auto] items-baseline gap-x-2 py-4 hover:bg-tone-1"
          >
            <span className="pl-1 font-label text-lg font-semibold tabular-nums text-tone-5">{index + 1}</span>
            <span className="flex min-w-0 items-baseline gap-2">
              <span className="font-label text-lg font-semibold text-ink">{problem.title}</span>
              <span aria-hidden className="leader h-2 min-w-6 flex-1 self-center" />
            </span>
            <span className="flex items-center gap-3 pr-1 text-sm text-tone-6">
              <ProblemStatus slug={problem.slug} />
              {difficultyNames[problem.difficulty]}
              <ChevronRight aria-hidden className="size-4 text-tone-4 group-hover:text-ink" strokeWidth={2} />
            </span>
          </Link>
        </li>
      ))}
    </ol>
  );
}
