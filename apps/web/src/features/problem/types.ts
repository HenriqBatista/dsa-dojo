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
  /** O MDX cru do passo, para o contexto do tutor (só os abertos vão para a API). */
  source: string;
};
