import { describe, expect, it } from 'vitest';
import {
  addSubmission,
  emptyProgress,
  MAX_SUBMISSIONS,
  parseProgress,
  progressInView,
  type SubmissionInput,
  withSolutionOpened,
  withStepOpened,
} from './progress-store';

const input = (overrides: Partial<SubmissionInput> = {}): SubmissionInput => ({
  lang: 'ts',
  status: 'ok',
  passed: 9,
  total: 10,
  code: 'export function twoSum() {}',
  durationMs: 12,
  ...overrides,
});

describe('parseProgress', () => {
  it('aceita o formato antigo, sem submissões, sem perder passos nem solução', () => {
    const old = { startedAt: 1000, openedSteps: { 0: 5000, 1: 9000 }, solutionOpenedAt: 20000 };
    expect(parseProgress(old)).toEqual({
      startedAt: 1000,
      openedSteps: { 0: 5000, 1: 9000 },
      solutionOpenedAt: 20000,
      submissions: [],
      solvedAt: null,
    });
  });

  it('descarta só a submissão inválida', () => {
    const valid = addSubmission(emptyProgress(0), input(), 1000).submissions[0];
    const parsed = parseProgress({
      startedAt: 0,
      openedSteps: {},
      solutionOpenedAt: null,
      submissions: [valid, { lang: 'rb', passed: 'x' }, null],
      solvedAt: null,
    });
    expect(parsed?.submissions).toEqual([valid]);
  });

  it('recusa o essencial corrompido', () => {
    expect(parseProgress(null)).toBeNull();
    expect(parseProgress({ startedAt: 'ontem', openedSteps: {} })).toBeNull();
    expect(parseProgress({ startedAt: 0, openedSteps: {}, solutionOpenedAt: 'x' })).toBeNull();
  });
});

describe('addSubmission', () => {
  it('grava a tentativa com o tempo, a data e a ajuda usada até ali', () => {
    const progress = { ...emptyProgress(1000), openedSteps: { 0: 2000, 1: 3000 }, solutionOpenedAt: 4000 };
    const next = addSubmission(progress, input(), 61_000);
    expect(next.submissions).toEqual([
      { ...input(), at: 60_000, submittedAt: 61_000, openedSteps: 2, solutionOpened: true },
    ]);
    expect(next.solvedAt).toBeNull();
  });

  it('mantém a ordem de envio e o limite', () => {
    let progress = emptyProgress(0);
    for (let i = 0; i < MAX_SUBMISSIONS + 5; i++) progress = addSubmission(progress, input({ durationMs: i }), i);
    expect(progress.submissions).toHaveLength(MAX_SUBMISSIONS);
    expect(progress.submissions[0]?.durationMs).toBe(5);
    expect(progress.submissions.at(-1)?.durationMs).toBe(MAX_SUBMISSIONS + 4);
  });

  it('resolve no primeiro envio que passa em tudo, e não muda depois', () => {
    let progress = addSubmission(emptyProgress(0), input(), 100);
    progress = addSubmission(progress, input({ passed: 10 }), 200);
    expect(progress.solvedAt).toBe(200);
    progress = addSubmission(progress, input({ passed: 10 }), 300);
    progress = addSubmission(progress, input({ passed: 0 }), 400);
    expect(progress.solvedAt).toBe(200);
  });

  it('erro de compilação e timeout não resolvem', () => {
    let progress = addSubmission(emptyProgress(0), input({ status: 'compile-error', passed: 0 }), 100);
    progress = addSubmission(progress, input({ status: 'timeout', passed: 10 }), 200);
    expect(progress.solvedAt).toBeNull();
  });
});

describe('revisão vencida', () => {
  const start = 1_000_000;
  const review = { dueAt: start + 100_000, openedSteps: {}, solutionOpenedAt: null };
  const solved = {
    ...emptyProgress(start),
    openedSteps: { 0: 1000 },
    solutionOpenedAt: 2000,
    solvedAt: 3000,
    review,
  };

  it('mostra fechado o que foi aberto antes do vencimento', () => {
    const view = progressInView(solved);
    expect(view.openedSteps).toEqual({});
    expect(view.solutionOpenedAt).toBeNull();
    expect(progressInView(emptyProgress(start))).toEqual(emptyProgress(start));
  });

  it('reabrir marca só na revisão e mantém a primeira abertura', () => {
    const now = start + 200_000;
    const step = withStepOpened(solved, 0, now);
    expect(step.openedSteps).toEqual({ 0: 1000 });
    expect(step.review?.openedSteps).toEqual({ 0: 200_000 });

    const solution = withSolutionOpened(solved, now);
    expect(solution.solutionOpenedAt).toBe(2000);
    expect(solution.review?.solutionOpenedAt).toBe(200_000);
  });

  it('um passo novo na revisão entra nos dois', () => {
    const step = withStepOpened(solved, 1, start + 200_000);
    expect(step.openedSteps).toEqual({ 0: 1000, 1: 200_000 });
    expect(step.review?.openedSteps).toEqual({ 1: 200_000 });
  });
});
