import { difficultyNames, patternNames } from '@dsa-dojo/content';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { MDXRemote } from 'next-mdx-remote/rsc';
import type { ComponentProps } from 'react';
import { ProblemScreen } from '@/features/problem/ProblemScreen';
import { listProblemSlugs, loadProblem } from '@/lib/content';

// Dentro do item 0 do cartão, os títulos do enunciado descem um nível.
const mdxComponents = {
  h2: (props: ComponentProps<'h3'>) => <h3 {...props} />,
};

export function generateStaticParams() {
  return listProblemSlugs().map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps<'/problems/[slug]'>): Promise<Metadata> {
  const { slug } = await params;
  const problem = await loadProblem(slug);
  return { title: problem ? `${problem.meta.title} · DSA Dojo` : 'DSA Dojo' };
}

export default async function ProblemPage({ params }: PageProps<'/problems/[slug]'>) {
  const { slug } = await params;
  const problem = await loadProblem(slug);
  if (!problem) notFound();

  return (
    <ProblemScreen
      problem={{
        meta: problem.meta,
        patternName: patternNames[problem.meta.pattern],
        difficultyName: difficultyNames[problem.meta.difficulty],
        visibleTests: problem.visibleTests,
        hiddenCount: problem.hiddenCount,
        starters: problem.starters,
      }}
      statement={<MDXRemote source={problem.statement} components={mdxComponents} />}
      statementSource={problem.statement}
      steps={problem.steps.map((step) => ({
        title: step.title,
        body: <MDXRemote source={step.body} components={mdxComponents} />,
        // O texto cru vai para o tutor. Não revela nada novo: o corpo já vai renderizado no payload.
        source: step.body,
      }))}
    />
  );
}
