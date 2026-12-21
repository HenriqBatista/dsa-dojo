import { difficultyNames, patternNames } from '@dsa-dojo/content';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ThemeToggle } from '@/components/ThemeToggle';
import { SessionCell } from '@/features/auth/SessionCell';
import { type ReviewProblem, ReviewScreen } from '@/features/review/ReviewScreen';
import { listProblemSlugs, loadProblem } from '@/lib/content';

export const metadata: Metadata = { title: 'Revisão · DSA Dojo' };

export default async function ReviewPage() {
  const problems: Record<string, ReviewProblem> = {};
  for (const problem of await Promise.all(listProblemSlugs().map(loadProblem))) {
    if (!problem) continue;
    problems[problem.meta.slug] = {
      title: problem.meta.title,
      patternName: patternNames[problem.meta.pattern],
      difficultyName: difficultyNames[problem.meta.difficulty],
    };
  }

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="flex h-14 shrink-0 items-stretch border-b border-rule">
        <Link
          href="/"
          className="flex items-center px-5 font-label text-[0.9375rem] font-bold uppercase tracking-[0.16em] text-ink sm:px-6"
        >
          DSA Dojo
        </Link>
        <div className="ml-auto flex">
          <SessionCell />
          <ThemeToggle />
        </div>
      </header>
      <main className="mx-auto w-full max-w-3xl px-5 py-12 sm:px-6">
        <h1 className="font-label text-[2.5rem] leading-none font-semibold text-ink">Revisão</h1>
        <p className="mt-3 max-w-prose text-tone-7">
          Quem resolve com ajuda revê em 3 dias; sem ajuda, em 7. Resolva de novo, com todos os casos passando, e a
          próxima revisão é agendada.
        </p>
        <ReviewScreen problems={problems} />
      </main>
    </div>
  );
}
