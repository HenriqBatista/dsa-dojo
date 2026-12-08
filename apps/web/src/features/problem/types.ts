import type { ProblemMeta, TestCase } from '@dsa-dojo/content';
import type { ReactNode } from 'react';
import type { Lang } from '@/lib/content';

export type { Lang };

export const langNames: Record<Lang, string> = { ts: 'TypeScript', py: 'Python' };

// O que o cliente recebe: sem soluções e sem casos ocultos.
export type ProblemView = {
  meta: ProblemMeta;
  patternName: string;
  difficultyName: string;
  visibleTests: TestCase[];
  hiddenCount: number;
  starters: Record<Lang, string>;
};

export type RenderedStep = {
  title: string;
  body: ReactNode;
};
