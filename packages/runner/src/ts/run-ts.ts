import type { CaseResult, LogLine, RunError, RunRequest, RunResult } from '../types';
import type { FromWorker, ToWorker } from './protocol';

/** O mínimo de um Worker que o runner usa (permite um Worker falso nos testes). */
export interface WorkerLike {
  postMessage(message: ToWorker): void;
  terminate(): void;
  onmessage: ((event: MessageEvent<FromWorker>) => void) | null;
  onerror: ((event: ErrorEvent) => void) | null;
}

export interface RunTsOptions {
  /** Tempo máximo da execução inteira, em ms (ADR 0002). */
  timeoutMs?: number;
  createWorker?: () => WorkerLike;
}

export const DEFAULT_TIMEOUT_MS = 3000;

function createTsWorker(): WorkerLike {
  return new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
}

/**
 * Roda o TS do usuário num Web Worker novo. Nunca rejeita: falhas viram `RunResult` com status.
 * No timeout o Worker é encerrado com `terminate()`, então um loop infinito não trava a aba.
 */
export function runTs(request: RunRequest, options: RunTsOptions = {}): Promise<RunResult> {
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const start = performance.now();
  const done: CaseResult[] = [];

  return new Promise((resolve) => {
    let worker: WorkerLike | undefined;
    let finished = false;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const finish = (status: RunResult['status'], extra: { error?: RunError; logs?: LogLine[] } = {}) => {
      if (finished) return;
      finished = true;
      clearTimeout(timer);
      worker?.terminate();
      const cases = request.cases.map((c, index): CaseResult => {
        const result = done[index];
        if (result) return result;
        const base = { index, hidden: c.hidden ?? false, expected: c.expected, logs: [] };
        return index === done.length && status === 'timeout'
          ? { ...base, status: 'timeout', error: { message: `Tempo esgotado (${timeoutMs} ms)` } }
          : { ...base, status: 'skipped' };
      });
      resolve({
        status,
        cases,
        logs: extra.logs ?? [],
        durationMs: performance.now() - start,
        ...(extra.error ? { error: extra.error } : {}),
      });
    };

    try {
      worker = (options.createWorker ?? createTsWorker)();
    } catch (e) {
      finish('error', {
        error: { message: `Não foi possível iniciar o Worker: ${e instanceof Error ? e.message : String(e)}` },
      });
      return;
    }
    const active = worker;

    active.onmessage = (event) => {
      const message = event.data;
      switch (message.type) {
        case 'case':
          done[message.result.index] = message.result;
          break;
        case 'done':
          finish('ok', { logs: message.logs });
          break;
        case 'compile-error':
          finish('compile-error', { error: message.error, logs: message.logs });
          break;
        case 'fatal':
          finish('error', { error: message.error });
          break;
      }
    };
    active.onerror = (event) => {
      event.preventDefault?.();
      finish('error', { error: { message: event.message || 'Erro no Worker' } });
    };

    timer = setTimeout(() => finish('timeout'), timeoutMs);
    active.postMessage({ ...request });
  });
}
