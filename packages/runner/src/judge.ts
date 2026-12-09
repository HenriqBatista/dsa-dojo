import { compare } from './compare';
import { diffValues } from './diff';
import type { CaseResult, CompareMode, LogLine, RunError, TestCase } from './types';

/** O que aconteceu ao chamar a função do usuário num caso, antes de comparar. */
export type CaseOutcome = ({ got: unknown } | { error: RunError }) & { logs: LogLine[]; timeMs?: number };

/** Monta o resultado de um caso: compara com o esperado e calcula o diff quando falha. Igual nas duas linguagens. */
export function judgeCase(testCase: TestCase, index: number, mode: CompareMode, outcome: CaseOutcome): CaseResult {
  const base = {
    index,
    hidden: testCase.hidden ?? false,
    expected: testCase.expected,
    logs: outcome.logs,
    ...(outcome.timeMs === undefined ? {} : { timeMs: outcome.timeMs }),
  };
  if ('error' in outcome) return { ...base, status: 'error', error: outcome.error };
  const { got } = outcome;
  if (compare(got, testCase.expected, mode)) return { ...base, status: 'pass', got };
  return { ...base, status: 'fail', got, diff: diffValues(testCase.expected, got, mode) };
}
