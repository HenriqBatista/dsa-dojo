import { afterEach, describe, expect, it, vi } from 'vitest';
import type { RunRequest } from '../types';
import type { FromPyWorker, ToPyWorker } from './protocol';
import { disposePython, type PyWorkerLike, preloadPython, runPython } from './run-python';

type Behavior = {
  /** Como responder ao `load`: pronto depois de `delayMs`, erro, ou nunca. */
  load: { ready: number } | { error: string } | 'never';
  /** Como responder ao `run`: rodar tudo passando, ou responder só o primeiro caso e travar. */
  run: 'pass' | 'hang';
};

/** Worker falso que segue o protocolo do worker.ts sem Pyodide. */
class FakePyWorker implements PyWorkerLike {
  onmessage: ((event: MessageEvent<FromPyWorker>) => void) | null = null;
  onerror: ((event: ErrorEvent) => void) | null = null;
  terminate = vi.fn();
  runs: number[] = [];

  constructor(private behavior: Behavior) {}

  private send(data: FromPyWorker, delayMs = 0) {
    setTimeout(() => this.onmessage?.(new MessageEvent('message', { data })), delayMs);
  }

  postMessage(message: ToPyWorker): void {
    const { behavior } = this;
    if (message.type === 'load') {
      if (behavior.load === 'never') return;
      if ('error' in behavior.load) this.send({ type: 'load-error', message: behavior.load.error });
      else this.send({ type: 'ready' }, behavior.load.ready);
      return;
    }
    const { id, inputs } = message;
    this.runs.push(id);
    this.send({ type: 'loaded', id, raw: JSON.stringify({ ok: true, logs: [] }) });
    // Simula `double`: devolve o dobro do primeiro argumento.
    const toSend = behavior.run === 'hang' ? inputs.slice(0, 1) : inputs;
    toSend.forEach((input, index) => {
      const [n] = JSON.parse(input) as [number];
      this.send({ type: 'case', id, index, raw: JSON.stringify({ got: n * 2, logs: [], timeMs: 1 }) });
    });
    if (behavior.run === 'pass') this.send({ type: 'done', id });
  }
}

const request: RunRequest = {
  lang: 'py',
  code: 'def double(n):\n    return n * 2\n',
  functionName: 'double',
  compare: 'exact',
  cases: [
    { input: [1], expected: 2 },
    { input: [2], expected: 4 },
    { input: [3], expected: 6, hidden: true },
  ],
};

afterEach(() => {
  disposePython();
  vi.useRealTimers();
});

describe('runPython', () => {
  it('o timeout só começa depois que o Python fica pronto', async () => {
    vi.useFakeTimers();
    const worker = new FakePyWorker({ load: { ready: 5000 }, run: 'pass' });
    const pending = runPython(request, { createWorker: () => worker, timeoutMs: 3000 });
    await vi.advanceTimersByTimeAsync(5001);
    const result = await pending;
    expect(result.status).toBe('ok');
    expect(result.cases.map((c) => c.status)).toEqual(['pass', 'pass', 'pass']);
    expect(worker.terminate).not.toHaveBeenCalled();
  });

  it('reaproveita o Worker entre execuções', async () => {
    const create = vi.fn(() => new FakePyWorker({ load: { ready: 0 }, run: 'pass' }));
    await runPython(request, { createWorker: create });
    await runPython(request, { createWorker: create });
    expect(create).toHaveBeenCalledOnce();
  });

  it('no timeout encerra o Worker, e a próxima execução cria outro', async () => {
    vi.useFakeTimers();
    const hanging = new FakePyWorker({ load: { ready: 0 }, run: 'hang' });
    const pending = runPython(request, { createWorker: () => hanging, timeoutMs: 3000 });
    await vi.advanceTimersByTimeAsync(3001);
    const result = await pending;
    expect(result.status).toBe('timeout');
    expect(result.cases.map((c) => c.status)).toEqual(['pass', 'timeout', 'skipped']);
    expect(hanging.terminate).toHaveBeenCalledOnce();

    const fresh = new FakePyWorker({ load: { ready: 0 }, run: 'pass' });
    const next = runPython(request, { createWorker: () => fresh });
    await vi.advanceTimersByTimeAsync(10);
    expect((await next).status).toBe('ok');
  });

  it('erro de carregamento vira status error', async () => {
    const result = await runPython(request, {
      createWorker: () => new FakePyWorker({ load: { error: 'wasm' }, run: 'pass' }),
    });
    expect(result.status).toBe('error');
    expect(result.error?.message).toBe('Não foi possível carregar o Python: wasm');
    expect(result.cases.every((c) => c.status === 'skipped')).toBe(true);
  });

  it('o carregamento tem um limite próprio', async () => {
    vi.useFakeTimers();
    const pending = runPython(request, {
      createWorker: () => new FakePyWorker({ load: 'never', run: 'pass' }),
      loadTimeoutMs: 60_000,
    });
    await vi.advanceTimersByTimeAsync(60_001);
    expect((await pending).error?.message).toContain('tempo esgotado');
  });

  it('chamadas seguidas entram na fila, uma por vez', async () => {
    const worker = new FakePyWorker({ load: { ready: 0 }, run: 'pass' });
    const [a, b] = await Promise.all([
      runPython(request, { createWorker: () => worker }),
      runPython({ ...request, cases: request.cases.slice(0, 1) }, { createWorker: () => worker }),
    ]);
    expect(a.cases).toHaveLength(3);
    expect(b.cases).toHaveLength(1);
    expect(worker.runs).toHaveLength(2);
  });

  it('preloadPython aquece o Worker', async () => {
    const create = vi.fn(() => new FakePyWorker({ load: { ready: 0 }, run: 'pass' }));
    expect(await preloadPython({ createWorker: create })).toBe(true);
    await runPython(request, { createWorker: create });
    expect(create).toHaveBeenCalledOnce();
  });
});
