// Núcleo do runner de Python. O Worker (static/py-worker.mjs) só chama o harness e devolve as
// respostas cruas (JSON); aqui elas viram resultados tipados e comparados. `createPythonEngine`
// junta as duas partes com um Pyodide direto, para os testes em Node.
import type { PyodideAPI } from 'pyodide';
import { type CaseOutcome, judgeCase } from '../judge';
import type { CaseResult, CompareMode, IoSpec, LogLine, RunError, TestCase } from '../types';
import { HARNESS_PY } from './harness';

export type PyLoadResult = { ok: true; logs: LogLine[] } | { ok: false; error: RunError; logs: LogLine[] };

export interface PythonEngine {
  /** Executa o módulo do usuário num namespace novo e guarda `functionName` e a conversão `io`. */
  load(code: string, functionName: string, io?: IoSpec): PyLoadResult;
  /** Chama a função guardada com um caso e compara com o esperado. */
  runCase(testCase: TestCase, index: number, mode: CompareMode): CaseResult;
}

type PyFunction = (...args: string[]) => unknown;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function asRunError(value: unknown): RunError {
  if (!isRecord(value) || typeof value.message !== 'string') return { message: 'Erro desconhecido no Python' };
  return typeof value.line === 'number' ? { message: value.message, line: value.line } : { message: value.message };
}

function asLogs(value: unknown): LogLine[] {
  return Array.isArray(value) ? (value as LogLine[]) : [];
}

function parse(raw: unknown): Record<string, unknown> {
  const value: unknown = JSON.parse(String(raw));
  if (!isRecord(value)) throw new Error('O harness de Python devolveu uma resposta inesperada');
  return value;
}

/** Interpreta a resposta crua de `load` do harness. */
export function parseLoad(raw: unknown): PyLoadResult {
  const result = parse(raw);
  const logs = asLogs(result.logs);
  return result.ok === true ? { ok: true, logs } : { ok: false, error: asRunError(result.error), logs };
}

/** Interpreta a resposta crua de `run_case` do harness e compara com o esperado. */
export function judgeRawCase(raw: unknown, testCase: TestCase, index: number, mode: CompareMode): CaseResult {
  const result = parse(raw);
  const extra = {
    logs: asLogs(result.logs),
    ...(typeof result.timeMs === 'number' ? { timeMs: result.timeMs } : {}),
  };
  const outcome: CaseOutcome =
    'error' in result ? { error: asRunError(result.error), ...extra } : { got: result.got, ...extra };
  return judgeCase(testCase, index, mode, outcome);
}

/** Roda o harness direto num Pyodide (o mesmo que o Worker faz), para os testes. */
export function createPythonEngine(pyodide: PyodideAPI): PythonEngine {
  // O harness vive num namespace próprio; o código do usuário ganha outro a cada `load`.
  const namespace = pyodide.toPy({});
  pyodide.runPython(HARNESS_PY, { globals: namespace });
  const load = namespace.get('load') as PyFunction;
  const runCase = namespace.get('run_case') as PyFunction;

  return {
    load: (code, functionName, io) => parseLoad(load(code, functionName, JSON.stringify(io ?? null))),
    runCase: (testCase, index, mode) => judgeRawCase(runCase(JSON.stringify(testCase.input)), testCase, index, mode),
  };
}
