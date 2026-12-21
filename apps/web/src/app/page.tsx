import { difficultyNames, patternNames } from '@dsa-dojo/content';
import { CalendarClock, ChevronRight } from 'lucide-react';
import Link from 'next/link';
import { ThemeToggle } from '@/components/ThemeToggle';
import { SessionCell } from '@/features/auth/SessionCell';
import { ProblemStatus } from '@/features/problem/ProblemStatus';
import { listProblemSlugs, loadProblem } from '@/lib/content';

// Página inicial provisória: a lista de problemas, até as trilhas existirem.
export default async function Home() {
  const problems = (await Promise.all(listProblemSlugs().map(loadProblem)))
    .filter((problem) => problem !== null)
    .sort((a, b) => a.meta.order - b.meta.order);

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="flex h-14 shrink-0 items-stretch border-b border-rule">
        <span className="flex items-center px-5 font-label text-[0.9375rem] font-bold uppercase tracking-[0.16em] text-ink sm:px-6">
          DSA Dojo
        </span>
        <div className="ml-auto flex">
          <Link
            href="/review"
            className="flex shrink-0 items-center gap-2 border-l border-rule px-4 font-label text-sm font-semibold uppercase tracking-[0.08em] text-ink hover:bg-tone-1"
          >
            <CalendarClock aria-hidden className="size-3.5" strokeWidth={2} />
            Revisão
          </Link>
          <SessionCell />
          <ThemeToggle />
        </div>
      </header>
      <main className="mx-auto w-full max-w-3xl px-5 py-12 sm:px-6">
        <h1 className="font-label text-[2.5rem] leading-none font-semibold text-ink">Problemas</h1>
        <p className="mt-3 max-w-prose text-tone-7">
          Cada problema é um procedimento: leia o enunciado, tente, e abra os passos do raciocínio só quando travar.
        </p>
        <ol className="mt-8 border-b border-rule">
          {problems.map((problem) => (
            <li key={problem.meta.slug} className="border-t border-rule">
              <Link
                href={`/problems/${problem.meta.slug}`}
                className="group grid grid-cols-[2.25rem_1fr_auto] items-baseline gap-x-2 py-4 hover:bg-tone-1"
              >
                <span className="pl-1 font-label text-lg font-semibold tabular-nums text-tone-5">
                  {problem.meta.order}
                </span>
                <span className="flex min-w-0 items-baseline gap-2">
                  <span className="font-label text-lg font-semibold text-ink">{problem.meta.title}</span>
                  <span aria-hidden className="leader h-2 min-w-6 flex-1 self-center" />
                </span>
                <span className="flex items-center gap-3 pr-1 text-sm text-tone-6">
                  <ProblemStatus slug={problem.meta.slug} />
                  {patternNames[problem.meta.pattern]} · {difficultyNames[problem.meta.difficulty]}
                  <ChevronRight aria-hidden className="size-4 text-tone-4 group-hover:text-ink" strokeWidth={2} />
                </span>
              </Link>
            </li>
          ))}
        </ol>
      </main>
    </div>
  );
}
