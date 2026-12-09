import { existsSync, readdirSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import {
  type ProblemMeta,
  parseReasoning,
  problemMetaSchema,
  type ReasoningStep,
  type TestCase,
  testsSchema,
} from '@dsa-dojo/content';

// O conteúdo é lido no servidor, no build (generateStaticParams) ou na requisição.
const problemsRoot = join(process.cwd(), '..', '..', 'packages', 'content', 'problems');

export type Lang = 'ts' | 'py';

export type Problem = {
  meta: ProblemMeta;
  statement: string;
  steps: ReasoningStep[];
  visibleTests: TestCase[];
  hiddenCount: number;
  starters: Record<Lang, string>;
};

export function listProblemSlugs(): string[] {
  if (!existsSync(problemsRoot)) return [];
  return readdirSync(problemsRoot, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name);
}

function read(slug: string, file: string): Promise<string> {
  return readFile(join(problemsRoot, slug, file), 'utf8');
}

export async function loadProblem(slug: string): Promise<Problem | null> {
  'use cache';
  if (!listProblemSlugs().includes(slug)) return null;

  const [metaRaw, statement, reasoning, testsRaw, starterTs, starterPy] = await Promise.all([
    read(slug, 'meta.json'),
    read(slug, 'statement.mdx'),
    read(slug, 'reasoning.mdx'),
    read(slug, 'tests.json'),
    read(slug, 'starter.ts'),
    read(slug, 'starter.py'),
  ]);
  const tests = testsSchema.parse(JSON.parse(testsRaw));

  return {
    meta: problemMetaSchema.parse(JSON.parse(metaRaw)),
    statement,
    steps: parseReasoning(reasoning),
    // Os casos ocultos nunca vão para o cliente: só a contagem.
    visibleTests: tests.filter((test) => !test.hidden),
    hiddenCount: tests.filter((test) => test.hidden).length,
    starters: { ts: starterTs, py: starterPy },
  };
}

// A solução só é lida quando o usuário abre a tampa de Soluções.
export async function loadSolutions(slug: string): Promise<Record<Lang, string> | null> {
  'use cache';
  if (!listProblemSlugs().includes(slug)) return null;
  const [ts, py] = await Promise.all([read(slug, 'solution.ts'), read(slug, 'solution.py')]);
  return { ts, py };
}

// Todos os casos, ocultos inclusive: só saem do servidor quando o usuário clica em Submeter.
export async function loadAllTests(slug: string): Promise<TestCase[] | null> {
  'use cache';
  if (!listProblemSlugs().includes(slug)) return null;
  return testsSchema.parse(JSON.parse(await read(slug, 'tests.json')));
}
