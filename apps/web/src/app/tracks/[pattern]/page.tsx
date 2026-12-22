import { patternSlugs } from '@dsa-dojo/content';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { MDXRemote } from 'next-mdx-remote/rsc';
import type { ComponentProps } from 'react';
import { TrackScreen } from '@/features/tracks/TrackScreen';
import { loadLesson, loadTracks } from '@/lib/content';

// A lição fica sob o título "Lição" (h2): os títulos dela descem um nível.
const mdxComponents = {
  h2: (props: ComponentProps<'h3'>) => <h3 {...props} />,
  h3: (props: ComponentProps<'h4'>) => <h4 {...props} />,
};

// Todos os padrões, inclusive os sem conteúdo: o 404 deles também sai pronto do build.
export function generateStaticParams() {
  return patternSlugs.map((pattern) => ({ pattern }));
}

async function findTrack(pattern: string) {
  return (await loadTracks()).find((track) => track.pattern === pattern && track.available);
}

export async function generateMetadata({ params }: PageProps<'/tracks/[pattern]'>): Promise<Metadata> {
  const track = await findTrack((await params).pattern);
  return { title: track ? `${track.name} · DSA Dojo` : 'DSA Dojo' };
}

export default async function TrackPage({ params }: PageProps<'/tracks/[pattern]'>) {
  const track = await findTrack((await params).pattern);
  if (!track) notFound();
  const lesson = await loadLesson(track.pattern);

  return (
    <TrackScreen
      track={track}
      lesson={lesson === null ? null : <MDXRemote source={lesson} components={mdxComponents} />}
    />
  );
}
