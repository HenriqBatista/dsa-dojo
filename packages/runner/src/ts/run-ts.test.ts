import { describe, expect, it, vi } from 'vitest';
import type { RunRequest } from '../types';
import { executeCases, loadFunction } from './execute';
import type { FromWorker, ToWorker } from './protocol';
import { runTs, type WorkerLike } from './run-ts';
import { transpileTs } from './transpile';

/** Worker falso: executa o mesmo pipeline do worker.ts no processo, de forma assíncrona. */
class InProcessWorker implements WorkerLike {
  onmessage: ((event: MessageEvent<FromWorker>) => void) | null = null;
  onerror: ((event: ErrorEvent) => void) | null = null;
  terminate = vi.fn();

  postMessage(request: ToWorker): void {
    const send = (data: FromWorker) => queueMicrotask(() => this.onmessage?.(new MessageEvent('message', { data })));
    const compiled = transpileTs(request.code, request.functionName);
    if (!compiled.ok) {
      send({ type: 'compile-error', error: compiled.error, logs: [] });
      return;
    }
    const loaded = loadFunction(compiled.code, request.functionName);
    if (!loaded.ok) {
      send({ type: 'compile-error', error: loaded.error, logs: loaded.logs });
      return;
    }
    executeCases(loaded.fn, loaded.console, request.cases, request.compare, (result) => send({ type: 'case', result }));
    send({ type: 'done', logs: loaded.logs });
  }
}

/** Worker que responde só o primeiro caso e depois "trava" (como um loop infinito). */
class HangingWorker implements WorkerLike {
  onmessage: ((event: MessageEvent<FromWorker>) => void) | null = null;
  onerror: ((event: ErrorEvent) => void) | null = null;
  terminate = vi.fn();

  postMessage(request: ToWorker): void {
    const first = request.cases[0];
    if (!first) return;
    const result = {
      index: 0,
      hidden: false,
      status: 'pass' as const,
      expected: first.expected,
      got: first.expected,
      logs: [],
    };
    queueMicrotask(() => this.onmessage?.(new MessageEvent<FromWorker>('message', { data: { type: 'case', result } })));
  }
}

const request: RunRequest = {
  lang: 'ts',
  code: 'export function double(n: number): number { return n * 2; }',
  functionName: 'double',
  compare: 'exact',
  cases: [
    { input: [1], expected: 2 },
    { input: [2], expected: 4 },
    { input: [3], expected: 7, hidden: true },
  ],
};

describe('runTs', () => {
  it('devolve o resultado de cada caso e encerra o Worker', async () => {
    const worker = new InProcessWorker();
    const result = await runTs(request, { createWorker: () => worker });
    expect(result.status).toBe('ok');
    expect(result.cases.map((c) => c.status)).toEqual(['pass', 'pass', 'fail']);
    expect(result.cases[2]?.hidden).toBe(true);
    expect(worker.terminate).toHaveBeenCalledOnce();
  });

  it('erro de compilação não roda nenhum caso', async () => {
    const result = await runTs(
      { ...request, code: 'function double( {' },
      { createWorker: () => new InProcessWorker() },
    );
    expect(result.status).toBe('compile-error');
    expect(result.error?.line).toBe(1);
    expect(result.cases.every((c) => c.status === 'skipped')).toBe(true);
  });

  it('no timeout encerra o Worker e marca o caso corrente e os seguintes', async () => {
    vi.useFakeTimers();
    const worker = new HangingWorker();
    const pending = runTs(request, { createWorker: () => worker, timeoutMs: 3000 });
    await vi.advanceTimersByTimeAsync(3000);
    const result = await pending;
    vi.useRealTimers();

    expect(worker.terminate).toHaveBeenCalledOnce();
    expect(result.status).toBe('timeout');
    expect(result.cases.map((c) => c.status)).toEqual(['pass', 'timeout', 'skipped']);
    expect(result.cases[1]?.error?.message).toContain('Tempo esgotado');
  });

  it('falha ao criar o Worker vira status error', async () => {
    const result = await runTs(request, {
      createWorker: () => {
        throw new Error('sem Worker');
      },
    });
    expect(result.status).toBe('error');
    expect(result.error?.message).toContain('sem Worker');
  });
});
