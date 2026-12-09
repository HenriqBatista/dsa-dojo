import type { CaseResult, RunResult, TestCase } from './types';

/**
 * Completa a lista de resultados de uma execução: os casos que chegaram ficam como estão; no
 * timeout, o primeiro que faltou vira `timeout`; o resto vira `skipped`.
 */
export function collectCases(
  cases: TestCase[],
  done: CaseResult[],
  status: RunResult['status'],
  timeoutMs: number,
): CaseResult[] {
  return cases.map((c, index): CaseResult => {
    const result = done[index];
    if (result) return result;
    const base = { index, hidden: c.hidden ?? false, expected: c.expected, logs: [] };
    return index === done.length && status === 'timeout'
      ? { ...base, status: 'timeout', error: { message: `Tempo esgotado (${timeoutMs} ms)` } }
      : { ...base, status: 'skipped' };
  });
}
