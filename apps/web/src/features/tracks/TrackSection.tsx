import Link from 'next/link';
import { ProblemList } from './ProblemList';
import { TrackProgress } from './TrackProgress';
import type { Track } from './tracks';

const leader = <span aria-hidden className="leader h-2 min-w-6 flex-1 self-center" />;

// Uma trilha na página inicial: o nome leva à lição, e os problemas ficam logo abaixo.
export function TrackSection({ track }: { track: Track }) {
  if (!track.available) {
    return (
      <section className="flex items-baseline gap-2">
        <h2 className="font-label text-2xl leading-tight font-semibold text-tone-6">{track.name}</h2>
        {leader}
        <span className="shrink-0 font-mono text-xs text-tone-6">Em preparação</span>
      </section>
    );
  }

  return (
    <section>
      <div className="flex items-baseline gap-2">
        <h2 className="font-label text-2xl leading-tight font-semibold text-ink">
          <Link href={`/tracks/${track.pattern}`} className="hover:underline">
            {track.name}
          </Link>
        </h2>
        {leader}
        {track.problems.length > 0 ? (
          <TrackProgress slugs={track.problems.map((problem) => problem.slug)} />
        ) : (
          <span className="shrink-0 font-mono text-xs text-tone-6">Só a lição</span>
        )}
      </div>
      {track.problems.length > 0 && (
        <div className="mt-3">
          <ProblemList problems={track.problems} label={`Problemas de ${track.name}`} />
        </div>
      )}
    </section>
  );
}
