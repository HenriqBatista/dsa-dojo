import { collectCases } from '../result';
import type { CaseResult, LogLine, RunError, RunRequest, RunResult } from '../types';
import { judgeRawCase, parseLoad } from './engine';
import { HARNESS_PY } from './harness';
import type { FromPyWorker, ToPyWorker } from './protocol';

/** O mínimo de um Worker que o runner de Python usa (permite um Worker falso nos testes). */
export interface PyWorkerLike {
  postMessage(message: ToPyWorker): void;
  terminate(): void;
  onmessage: ((event: MessageEvent<FromPyWorker>) => void) | null;
  onerror: ((event: ErrorEvent) => void) | null;
}

export interface RunPythonOptions {
  /** Tempo máximo da execução, em ms, contado depois que o Python está pronto (ADR 0002). */
  timeoutMs?: number;
  /** Tempo máximo para carregar o Pyodide, em ms. */
  loadTimeoutMs?: number;
  /** Onde o app serve os arquivos do Pyodide. */
  indexURL?: string;
  /** Recebe o `indexURL` absoluto. */
  createWorker?: (indexURL: string) => PyWorkerLike;
}

export const PY_DEFAULT_TIMEOUT_MS = 3000;
export const PY_LOAD_TIMEOUT_MS = 60_000;
export const PYODIDE_INDEX_URL = '/pyodide/';

type RunMessage = Exclude<FromPyWorker, { type: 'ready' } | { type: 'load-error' }>;

interface PyWorkerState {
  worker: PyWorkerLike;
  /** Resolve com `null` quando o Python está pronto, ou com o erro de carregamento. */
  ready: Promise<RunError | null>;
  onRunMessage?: (message: RunMessage) => void;
  onCrash?: (error: RunError) => void;
}

let state: PyWorkerState | undefined;
let queue: Promise<unknown> = Promise.resolve();
let nextId = 1;

/** O Worker é um arquivo estático servido junto com o Pyodide (ver static/py-worker.mjs). */
function createPyWorker(indexURL: string): PyWorkerLike {
  return new Worker(`${indexURL}worker.mjs`, { type: 'module' });
}

function absoluteIndexURL(indexURL: string): string {
  const base = typeof location === 'undefined' ? 'http://localhost/' : location.href;
  const url = new URL(indexURL, base).href;
  return url.endsWith('/') ? url : `${url}/`;
}

const messageOf = (e: unknown) => (e instanceof Error ? e.message : String(e));

/** Encerra o Worker de Python; a próxima execução cria e carrega outro. */
export function disposePython(): void {
  state?.worker.terminate();
  state = undefined;
}

function ensureWorker(options: RunPythonOptions): PyWorkerState {
  if (state) return state;
  const indexURL = absoluteIndexURL(options.indexURL ?? PYODIDE_INDEX_URL);
  const worker = (options.createWorker ?? createPyWorker)(indexURL);
  const current: PyWorkerState = { worker, ready: Promise.resolve(null) };
  current.ready = new Promise((resolve) => {
    const loadFailed = (message: string) => {
      clearTimeout(timer);
      resolve({ message: `Não foi possível carregar o Python: ${message}` });
    };
    const timer = setTimeout(() => loadFailed('tempo esgotado'), options.loadTimeoutMs ?? PY_LOAD_TIMEOUT_MS);
    worker.onmessage = (event) => {
      const message = event.data;
      if (message.type === 'ready') {
        clearTimeout(timer);
        resolve(null);
      } else if (message.type === 'load-error') {
        loadFailed(message.message);
      } else {
        current.onRunMessage?.(message);
      }
    };
    worker.onerror = (event) => {
      event.preventDefault?.();
      const message = event.message || 'erro no Worker';
      loadFailed(message);
      current.onCrash?.({ message });
    };
  });
  worker.postMessage({ type: 'load', indexURL, harness: HARNESS_PY });
  state = current;
  return current;
}

function errorResult(request: RunRequest, error: RunError, start: number): RunResult {
  return {
    status: 'error',
    error,
    cases: collectCases(request.cases, [], 'error', 0),
    logs: [],
    durationMs: performance.now() - start,
  };
}

async function execute(request: RunRequest, options: RunPythonOptions): Promise<RunResult> {
  const loadStart = performance.now();
  let current: PyWorkerState;
  try {
    current = ensureWorker(options);
  } catch (e) {
    return errorResult(request, { message: `Não foi possível iniciar o Worker: ${messageOf(e)}` }, loadStart);
  }
  const loadError = await current.ready;
  if (loadError) {
    disposePython();
    return errorResult(request, loadError, loadStart);
  }

  const timeoutMs = options.timeoutMs ?? PY_DEFAULT_TIMEOUT_MS;
  const id = nextId++;
  const start = performance.now();
  const done: CaseResult[] = [];

  return new Promise((resolve) => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const finish = (status: RunResult['status'], extra: { error?: RunError; logs?: LogLine[] } = {}) => {
      clearTimeout(timer);
      current.onRunMessage = undefined;
      current.onCrash = undefined;
      // Depois de um timeout ou de uma falha, o Worker não é confiável: o próximo começa do zero.
      if (status === 'timeout' || status === 'error') disposePython();
      resolve({
        status,
        cases: collectCases(request.cases, done, status, timeoutMs),
        logs: extra.logs ?? [],
        durationMs: performance.now() - start,
        ...(extra.error ? { error: extra.error } : {}),
      });
    };

    let loadLogs: LogLine[] = [];
    current.onRunMessage = (message) => {
      if (message.id !== id) return;
      try {
        switch (message.type) {
          case 'loaded': {
            const loaded = parseLoad(message.raw);
            loadLogs = loaded.logs;
            if (!loaded.ok) finish('compile-error', { error: loaded.error, logs: loaded.logs });
            break;
          }
          case 'case': {
            const testCase = request.cases[message.index];
            if (testCase) done[message.index] = judgeRawCase(message.raw, testCase, message.index, request.compare);
            break;
          }
          case 'done':
            finish('ok', { logs: loadLogs });
            break;
          case 'fatal':
            finish('error', { error: { message: message.message } });
            break;
        }
      } catch (e) {
        finish('error', { error: { message: messageOf(e) } });
      }
    };
    current.onCrash = (error) => finish('error', { error });

    timer = setTimeout(() => finish('timeout'), timeoutMs);
    current.worker.postMessage({
      type: 'run',
      id,
      code: request.code,
      functionName: request.functionName,
      io: JSON.stringify(request.io ?? null),
      inputs: request.cases.map((c) => JSON.stringify(c.input)),
    });
  });
}

/**
 * Roda o Python do usuário no Worker de Python (criado e carregado na primeira chamada).
 * Uma execução por vez; nunca rejeita: falhas viram `RunResult` com status.
 */
export function runPython(request: RunRequest, options: RunPythonOptions = {}): Promise<RunResult> {
  const result = queue.then(() => execute(request, options));
  queue = result.catch(() => undefined);
  return result;
}

/** Aquece o Worker de Python antes da primeira execução. Resolve `true` quando o Python está pronto. */
export async function preloadPython(options: RunPythonOptions = {}): Promise<boolean> {
  try {
    const error = await ensureWorker(options).ready;
    if (error) disposePython();
    return error === null;
  } catch {
    return false;
  }
}
