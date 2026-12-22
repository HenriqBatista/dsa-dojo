import { ArrowDown, ChevronLeft } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { SiteHeader } from '@/components/SiteHeader';
import { ProblemList } from './ProblemList';
import { TrackProgress } from './TrackProgress';
import type { Track } from './tracks';

const sectionTitle = 'font-label text-[0.9375rem] font-semibold uppercase tracking-[0.06em] text-ink';

// A lição do padrão e, embaixo, os problemas em ordem de dificuldade. `lesson` é o MDX já renderizado.
export function TrackScreen({ track, lesson }: { track: Track; lesson: ReactNode | null }) {
  const hasProblems = track.problems.length > 0;

  return (
    <div className="flex min-h-dvh flex-col">
      <SiteHeader />
      <main className="mx-auto w-full max-w-3xl px-5 py-12 sm:px-6">
        <Link href="/" className="inline-flex items-center gap-1 text-sm text-tone-6 hover:text-ink">
          <ChevronLeft aria-hidden className="size-3.5" strokeWidth={2} />
          Trilhas
        </Link>
        <h1 className="mt-3 font-label text-[2.5rem] leading-none font-semibold text-ink">{track.name}</h1>
        {hasProblems && (
          <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
            <TrackProgress slugs={track.problems.map((problem) => problem.slug)} />
            {lesson && (
              // A lição pode ser longa: quem já leu vai direto para os problemas.
              <a href="#problems" className="inline-flex items-center gap-1 text-sm text-ink underline">
                <ArrowDown aria-hidden className="size-3.5" strokeWidth={2} />
                Ir para os problemas
              </a>
            )}
          </div>
        )}

        <section className="mt-10" aria-labelledby="lesson-title">
          <h2 id="lesson-title" className={sectionTitle}>
            Lição
          </h2>
          {lesson ? (
            <div className="prose-card mt-3 border-t border-rule pt-5">{lesson}</div>
          ) : (
            <p className="mt-3 border-y border-rule py-4 text-tone-7">
              Lição em preparação. Os problemas já podem ser resolvidos.
            </p>
          )}
        </section>

        <section id="problems" className="mt-12 scroll-mt-6" aria-labelledby="problems-title">
          <h2 id="problems-title" className={sectionTitle}>
            Problemas
          </h2>
          {hasProblems ? (
            <div className="mt-3">
              <ProblemList problems={track.problems} label={`Problemas de ${track.name}`} />
            </div>
          ) : (
            <p className="mt-3 border-y border-rule py-4 text-tone-7">Problemas em preparação.</p>
          )}
        </section>
      </main>
    </div>
  );
}
