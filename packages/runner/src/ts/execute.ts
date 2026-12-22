// Núcleo da execução de JS já transpilado. Roda dentro do Worker (e nos testes, em Node);
// nunca deve ser chamado na thread principal da página com código do usuário.
import { decodeArgs, encodeResult, ListNode, TreeNode } from '../helpers/nodes';
import { judgeCase } from '../judge';
import type { CaseResult, CompareMode, IoSpec, LogLevel, LogLine, RunError, TestCase } from '../types';

const SOURCE_URL = 'solution.ts';
const MAX_LOG_LINES = 200;
const LEVELS: LogLevel[] = ['log', 'info', 'warn', 'error', 'debug'];

type UserFunction = (...args: unknown[]) => unknown;
type FakeConsole = Record<LogLevel, (...args: unknown[]) => void>;

/** Quantas linhas o wrapper do `new Function` acrescenta antes do código (medido, não chutado). */
let wrapperOffset: number | undefined;
function lineOffset(): number {
  if (wrapperOffset !== undefined) return wrapperOffset;
  try {
    new Function('throw new Error("sonda")\n//# sourceURL=__probe.js')();
  } catch (e) {
    const match = e instanceof Error ? /__probe\.js:(\d+)/.exec(e.stack ?? '') : null;
    wrapperOffset = match?.[1] ? Number(match[1]) - 1 : 0;
  }
  return wrapperOffset ?? 0;
}

function toRunError(e: unknown): RunError {
  if (!(e instanceof Error)) return { message: `Erro: ${String(e)}` };
  const match = new RegExp(`${SOURCE_URL.replace('.', '\\.')}:(\\d+)`).exec(e.stack ?? '');
  const message = `${e.name}: ${e.message}`;
  if (!match?.[1]) return { message };
  const line = Number(match[1]) - lineOffset();
  return line > 0 ? { message, line } : { message };
}

function formatValue(value: unknown): string {
  if (typeof value === 'string') return value;
  if (value === undefined) return 'undefined';
  if (typeof value === 'function' || typeof value === 'symbol' || typeof value === 'bigint') return String(value);
  try {
    return JSON.stringify(value) ?? String(value);
  } catch {
    return String(value);
  }
}

/** Valor que pode atravessar o `postMessage`; o resto vira uma descrição em texto. */
function cloneable(value: unknown): unknown {
  try {
    return structuredClone(value);
  } catch {
    return `[valor não serializável: ${formatValue(value)}]`;
  }
}

function createConsole(): { console: FakeConsole; take: () => LogLine[] } {
  let lines: LogLine[] = [];
  let dropped = 0;
  const write =
    (level: LogLevel) =>
    (...args: unknown[]) => {
      if (lines.length >= MAX_LOG_LINES) {
        dropped++;
        return;
      }
      lines.push({ level, text: args.map(formatValue).join(' ') });
    };
  const fake = Object.fromEntries(LEVELS.map((l) => [l, write(l)])) as FakeConsole;
  const take = () => {
    const out = dropped ? [...lines, { level: 'warn' as const, text: `… ${dropped} linha(s) omitida(s)` }] : lines;
    lines = [];
    dropped = 0;
    return out;
  };
  return { console: fake, take };
}

export type LoadResult =
  | { ok: true; fn: UserFunction; logs: LogLine[]; console: ReturnType<typeof createConsole> }
  | { ok: false; error: RunError; logs: LogLine[] };

/** Avalia o módulo transpilado e encontra a função pedida. */
export function loadFunction(code: string, functionName: string): LoadResult {
  const sink = createConsole();
  const exports: Record<string, unknown> = {};
  const require = () => {
    throw new Error('imports não são suportados: escreva a solução num arquivo só');
  };
  try {
    // ListNode e TreeNode entram como parâmetros, como o console: o código do usuário os usa sem import.
    // O código fica numa função interna, para poder declarar a própria `class ListNode` sem conflitar com
    // o parâmetro. Ele começa na mesma linha do wrapper, para não deslocar as linhas dos erros.
    const module = new Function(
      'exports',
      'require',
      'console',
      'ListNode',
      'TreeNode',
      `(function () {${code}\n})();\n//# sourceURL=${SOURCE_URL}`,
    );
    module(exports, require, sink.console, ListNode, TreeNode);
  } catch (e) {
    return { ok: false, error: toRunError(e), logs: sink.take() };
  }
  const fn = exports[functionName];
  if (typeof fn !== 'function') {
    return { ok: false, error: { message: `A função ${functionName} não foi encontrada` }, logs: sink.take() };
  }
  return { ok: true, fn: fn as UserFunction, logs: sink.take(), console: sink };
}

/** Roda um caso e devolve o resultado comparado. */
export function runCase(
  fn: UserFunction,
  sink: ReturnType<typeof createConsole>,
  testCase: TestCase,
  index: number,
  mode: CompareMode,
  io?: IoSpec,
): CaseResult {
  const start = performance.now();
  try {
    // Clona a entrada: uma solução que altere o array não contamina os outros casos.
    // Com `io`, os arrays viram ListNode/TreeNode novos a cada caso, e o retorno volta a array.
    const args = decodeArgs(structuredClone(testCase.input), io);
    const got = cloneable(encodeResult(fn(...args), io));
    return judgeCase(testCase, index, mode, { got, logs: sink.take(), timeMs: performance.now() - start });
  } catch (e) {
    return judgeCase(testCase, index, mode, {
      error: toRunError(e),
      logs: sink.take(),
      timeMs: performance.now() - start,
    });
  }
}

/** Roda os casos em ordem, emitindo cada resultado assim que fica pronto. */
export function executeCases(
  fn: UserFunction,
  sink: ReturnType<typeof createConsole>,
  cases: TestCase[],
  mode: CompareMode,
  onCase: (result: CaseResult) => void,
  io?: IoSpec,
): void {
  cases.forEach((c, i) => {
    onCase(runCase(fn, sink, c, i, mode, io));
  });
}
