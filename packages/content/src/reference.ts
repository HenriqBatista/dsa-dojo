// Execução das soluções de referência (solution.ts e solution.py) contra o tests.json.
// Usado pelo `pnpm validate-content`; o código do usuário nunca passa por aqui.
import { execFileSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import {
  type CompareMode,
  compare,
  decodeArgs,
  encodeResult,
  HELPERS_PY,
  type IoSpec,
  ListNode,
  TreeNode,
} from '@dsa-dojo/runner';
import type { TestCase } from './schema';

export type CaseResult = { got: unknown } | { error: string };

export interface CaseFailure {
  index: number;
  hidden: boolean;
  expected: unknown;
  result: CaseResult;
}

const harness = join(dirname(fileURLToPath(import.meta.url)), 'py', 'harness.py');
const PY_TIMEOUT_MS = 30_000;

function errorMessage(e: unknown): string {
  return e instanceof Error ? `${e.name}: ${e.message}` : String(e);
}

export async function runTsReference(
  dir: string,
  functionName: string,
  cases: TestCase[],
  io?: IoSpec,
): Promise<CaseResult[]> {
  // A solução usa ListNode e TreeNode sem import, como no editor: ficam globais antes de carregá-la.
  Object.assign(globalThis, { ListNode, TreeNode });
  const mod: Record<string, unknown> = await import(pathToFileURL(join(dir, 'solution.ts')).href);
  const fn = mod[functionName];
  if (typeof fn !== 'function') throw new Error(`solution.ts não exporta a função ${functionName}`);
  return cases.map((c) => {
    try {
      // Clona a entrada: uma solução que altere o array não contamina os outros casos.
      // Com io, os arrays viram nós e o retorno volta a array, como no runner.
      return { got: encodeResult(fn(...decodeArgs(structuredClone(c.input), io)), io) };
    } catch (e) {
      return { error: errorMessage(e) };
    }
  });
}

function pythonCommand(): string {
  return process.env.PYTHON ?? (process.platform === 'win32' ? 'python' : 'python3');
}

export function runPyReference(dir: string, functionName: string, cases: TestCase[], io?: IoSpec): CaseResult[] {
  // Os helpers em Python são os mesmos do runner (HELPERS_PY), mandados junto com os casos.
  const input = JSON.stringify({
    path: join(dir, 'solution.py'),
    functionName,
    cases,
    helpers: HELPERS_PY,
    io: io ?? null,
  });
  let stdout: string;
  try {
    stdout = execFileSync(pythonCommand(), [harness], {
      input,
      encoding: 'utf8',
      timeout: PY_TIMEOUT_MS,
      // No Windows o stdio do Python usa cp1252 por padrão; forçamos UTF-8 (acentos nas mensagens).
      env: { ...process.env, PYTHONUTF8: '1', PYTHONIOENCODING: 'utf-8' },
    });
  } catch (e) {
    if (e instanceof Error && 'code' in e && e.code === 'ENOENT') {
      throw new Error('Python 3 não encontrado (defina a variável PYTHON)');
    }
    const stderr = e instanceof Error && 'stderr' in e ? String(e.stderr).trim() : '';
    throw new Error(stderr.split('\n').at(-1) || errorMessage(e));
  }
  const parsed: unknown = JSON.parse(stdout);
  if (!Array.isArray(parsed) || parsed.length !== cases.length) {
    throw new Error('o harness de Python devolveu uma resposta inesperada');
  }
  return parsed as CaseResult[];
}

/** Compara cada resultado com o esperado e devolve só as falhas. */
export function checkResults(results: CaseResult[], cases: TestCase[], mode: CompareMode): CaseFailure[] {
  const failures: CaseFailure[] = [];
  cases.forEach((c, index) => {
    const result = results[index] ?? { error: 'sem resultado' };
    if ('got' in result && compare(result.got, c.expected, mode)) return;
    failures.push({ index, hidden: c.hidden ?? false, expected: c.expected, result });
  });
  return failures;
}

export function describeFailure(f: CaseFailure): string {
  const label = `caso ${f.index + 1}${f.hidden ? ' (oculto)' : ''}`;
  const outcome = 'got' in f.result ? `obtido ${JSON.stringify(f.result.got)}` : `erro ${f.result.error}`;
  return `${label}: esperado ${JSON.stringify(f.expected)}, ${outcome}`;
}
