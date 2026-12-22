import { SiteHeader } from '@/components/SiteHeader';
import { TrackSection } from '@/features/tracks/TrackSection';
import { loadTracks } from '@/lib/content';

export default async function Home() {
  const tracks = await loadTracks();

  return (
    <div className="flex min-h-dvh flex-col">
      <SiteHeader />
      <main className="mx-auto w-full max-w-3xl px-5 py-12 sm:px-6">
        <h1 className="font-label text-[2.5rem] leading-none font-semibold text-ink">Trilhas</h1>
        <p className="mt-3 max-w-prose text-tone-7">
          Cada trilha ensina um padrão: a lição e depois os problemas. Cada problema é um procedimento: leia o
          enunciado, tente, e abra os passos do raciocínio só quando travar.
        </p>
        <div className="mt-10 flex flex-col gap-10">
          {tracks.map((track) => (
            <TrackSection key={track.pattern} track={track} />
          ))}
        </div>
      </main>
    </div>
  );
}
