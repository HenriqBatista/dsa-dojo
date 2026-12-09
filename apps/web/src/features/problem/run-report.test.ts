import type { CaseResult, RunResult } from '@dsa-dojo/runner';
import { describe, expect, it } from 'vitest';
import { buildReport } from './run-report';

const pass = (index: number, hidden = false): CaseResult => ({
  index,
  hidden,
  status: 'pass',
  expected: [0, 1],
  got: [0, 1],
  logs: [],
});

function result(cases: CaseResult[], extra: Partial<RunResult> = {}): RunResult {
  return { status: 'ok', cases, logs: [], durationMs: 14.4, ...extra };
}

describe('buildReport', () => {
  it('Rodar com tudo passando', () => {
    const report = buildReport(result([pass(0), pass(1), pass(2)]), 'run', 'ts');
    expect(report.visible.map((l) => l.status)).toEqual(['pass', 'pass', 'pass']);
    expect(report.hidden).toBeNull();
    expect(report.console[0]).toEqual({ kind: 'header', text: 'Rodar · TypeScript · 3/3 passaram · 14 ms' });
    expect(report.summary).toBe('Rodar: 3 de 3 casos passaram.');
  });

  it('Rodar com falha e erro: obtido, mensagem com linha e console por caso', () => {
    const report = buildReport(
      result([
        { ...pass(0), status: 'fail', got: [1, 0], logs: [{ level: 'log', text: 'oi' }] },
        { ...pass(1), status: 'error', got: undefined, error: { message: 'TypeError: x', line: 3 } },
      ]),
      'run',
      'py',
    );
    expect(report.visible).toEqual([
      { status: 'fail', got: [1, 0] },
      { status: 'error', error: { message: 'TypeError: x', line: 3 } },
    ]);
    expect(report.console.slice(1)).toEqual([
      { kind: 'log', prefix: 'caso 1', text: 'oi' },
      { kind: 'error', prefix: 'caso 2', text: 'TypeError: x (linha 3)' },
    ]);
  });

  it('Submeter não vaza nada dos ocultos: só número e status', () => {
    const secret = {
      ...pass(3, true),
      status: 'error' as const,
      expected: [42, 43],
      error: { message: 'IndexError: segredo', line: 7 },
      logs: [{ level: 'log' as const, text: 'entrada secreta [9, 9]' }],
    };
    const report = buildReport(result([pass(0), pass(1, true), pass(2), secret]), 'submit', 'py');
    expect(report.visible.map((l) => l.status)).toEqual(['pass', 'pass']);
    expect(report.hidden).toEqual({ total: 2, passed: 1, failures: [{ number: 2, status: 'error' }] });
    const everything = JSON.stringify(report);
    expect(everything).not.toContain('segredo');
    expect(everything).not.toContain('entrada secreta');
    expect(everything).not.toContain('42');
    expect(report.summary).toBe('Submeter: 3 de 4 casos passaram.');
  });

  it('erro de compilação', () => {
    const report = buildReport(
      result([{ ...pass(0), status: 'skipped' }], {
        status: 'compile-error',
        error: { message: 'Erro de sintaxe: Unexpected token', line: 2 },
      }),
      'run',
      'ts',
    );
    expect(report.console).toEqual([
      { kind: 'header', text: 'Rodar · TypeScript · erro de compilação' },
      { kind: 'error', text: 'Erro de sintaxe: Unexpected token (linha 2)' },
    ]);
    expect(report.summary).toBe('Rodar: erro de compilação na linha 2.');
  });

  it('timeout: caso corrente em Tempo, os seguintes Não rodou', () => {
    const report = buildReport(
      result(
        [
          pass(0),
          { ...pass(1), status: 'timeout', error: { message: 'Tempo esgotado (3000 ms)' } },
          { ...pass(2), status: 'skipped' },
        ],
        { status: 'timeout' },
      ),
      'run',
      'ts',
    );
    expect(report.visible.map((l) => l.status)).toEqual(['pass', 'timeout', 'skipped']);
    expect(report.console.at(-1)).toEqual({
      kind: 'error',
      text: 'Tempo esgotado no caso 2: os casos seguintes não rodaram.',
    });
  });

  it('timeout num oculto diz só o número do oculto', () => {
    const report = buildReport(
      result([pass(0), { ...pass(1, true), status: 'timeout' }], { status: 'timeout' }),
      'submit',
      'ts',
    );
    expect(report.console.at(-1)?.text).toBe('Tempo esgotado no oculto 1: os casos seguintes não rodaram.');
    expect(report.hidden?.failures).toEqual([{ number: 1, status: 'timeout' }]);
  });
});
