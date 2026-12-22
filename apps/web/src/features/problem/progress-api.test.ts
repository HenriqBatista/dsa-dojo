import { describe, expect, it } from 'vitest';
import { collectLocalProgress, parseApiProgress, parseProgressList, progressFingerprint } from './progress-api';
import { addSubmission, emptyProgress, progressStorageKey, withSolutionOpened, withStepOpened } from './progress-store';

const apiSubmission = {
  id: 1,
  problemSlug: 'two-sum',
  lang: 'py',
  status: 'ok',
  passed: 3,
  total: 3,
  openedSteps: 2,
  solutionOpened: false,
  code: 'pass',
  durationMs: 7,
  createdAt: '2026-01-01T00:00:05.000Z',
};

const apiProgress = {
  problemSlug: 'two-sum',
  startedAt: '2026-01-01T00:00:00+00:00',
  openedSteps: { '0': 1000, '2': 3000 },
  solutionOpenedAtMs: null,
  solvedAtMs: 5000,
  hintsUsed: 0,
  submissions: [apiSubmission],
};

describe('parseApiProgress', () => {
  it('lê a revisão vencida, com os passos reabertos', () => {
    const progress = parseApiProgress({
      ...apiProgress,
      review: { dueAt: '2026-01-08T00:00:00Z', openedSteps: { '2': 604_900_000 }, solutionOpenedAtMs: null },
    });
    expect(progress.review).toEqual({
      dueAt: Date.parse('2026-01-08T00:00:00Z'),
      openedSteps: { 2: 604_900_000 },
      solutionOpenedAt: null,
    });
    expect(parseApiProgress({ ...apiProgress, review: null }).review).toBeUndefined();
  });

  it('converte para o formato local, com tempos relativos ao início', () => {
    const start = Date.parse('2026-01-01T00:00:00Z');
    expect(parseApiProgress(apiProgress)).toEqual({
      startedAt: start,
      openedSteps: { 0: 1000, 2: 3000 },
      solutionOpenedAt: null,
      solvedAt: 5000,
      hintsUsed: 0,
      submissions: [
        {
          at: 5000,
          submittedAt: start + 5000,
          lang: 'py',
          status: 'ok',
          passed: 3,
          total: 3,
          openedSteps: 2,
          solutionOpened: false,
          code: 'pass',
          durationMs: 7,
        },
      ],
    });
  });

  it('lê as dicas pedidas ao tutor', () => {
    expect(parseApiProgress({ ...apiProgress, hintsUsed: 3 }).hintsUsed).toBe(3);
  });

  it('recusa o que não é progresso', () => {
    expect(() => parseApiProgress({ ...apiProgress, hintsUsed: '3' })).toThrow();
    expect(() => parseApiProgress({ ...apiProgress, review: { dueAt: 'ontem', openedSteps: {} } })).toThrow();
    expect(() => parseApiProgress(null)).toThrow();
    expect(() => parseApiProgress({ ...apiProgress, startedAt: 'ontem' })).toThrow();
    expect(() => parseApiProgress({ ...apiProgress, openedSteps: { '0': 'x' } })).toThrow();
    expect(() => parseApiProgress({ ...apiProgress, submissions: [{ ...apiSubmission, lang: 'rb' }] })).toThrow();
  });
});

describe('parseProgressList', () => {
  it('valida cada item', () => {
    const item = { problemSlug: 'two-sum', solved: true, attempts: 2 };
    expect(parseProgressList([item])).toEqual([item]);
    expect(() => parseProgressList([{ ...item, attempts: '2' }])).toThrow();
    expect(() => parseProgressList({})).toThrow();
  });
});

function fakeStorage(entries: Record<string, string>): Pick<Storage, 'length' | 'key' | 'getItem'> {
  const keys = Object.keys(entries);
  return {
    length: keys.length,
    key: (index) => keys[index] ?? null,
    getItem: (key) => entries[key] ?? null,
  };
}

describe('collectLocalProgress', () => {
  const input = { lang: 'ts' as const, status: 'ok' as const, passed: 1, total: 1, durationMs: 3 };
  const progress = addSubmission(emptyProgress(1000), { ...input, code: 'ok' }, 2000);

  it('junta só as chaves de progresso válidas, com o slug', () => {
    const storage = fakeStorage({
      [progressStorageKey('two-sum')]: JSON.stringify(progress),
      [progressStorageKey('quebrado')]: '{não é json',
      [progressStorageKey('Slug Inválido')]: JSON.stringify(progress),
      'dsa-dojo:code:two-sum:ts': 'código',
    });
    expect(collectLocalProgress(storage)).toEqual([{ problemSlug: 'two-sum', ...progress }]);
  });

  it('deixa de fora submissões com código acima do limite da API', () => {
    const big = addSubmission(progress, { ...input, code: 'x'.repeat(50_001) }, 3000);
    const [collected] = collectLocalProgress(fakeStorage({ [progressStorageKey('two-sum')]: JSON.stringify(big) }));
    expect(collected?.submissions.map((s) => s.code)).toEqual(['ok']);
  });

  it('arredonda os tempos, troca negativos por zero e descarta passos fora do intervalo', () => {
    const messy = {
      startedAt: 1000,
      openedSteps: { 0: -120, 1: 2500.6, 100: 3000 },
      solutionOpenedAt: 4000.4,
      solvedAt: null,
      submissions: [{ ...progress.submissions[0], at: -5, durationMs: 14.4 }],
    };
    const [collected] = collectLocalProgress(fakeStorage({ [progressStorageKey('two-sum')]: JSON.stringify(messy) }));
    expect(collected?.openedSteps).toEqual({ 0: 0, 1: 2501 });
    expect(collected?.solutionOpenedAt).toBe(4000);
    expect(collected?.submissions[0]).toMatchObject({ at: 0, durationMs: 14 });
  });
});

describe('progressFingerprint', () => {
  const a = { problemSlug: 'a', ...emptyProgress(1000) };
  const b = { problemSlug: 'b', ...emptyProgress(2000) };

  it('não depende da ordem dos problemas', async () => {
    expect(await progressFingerprint([a, b])).toBe(await progressFingerprint([b, a]));
  });

  it('muda quando o progresso muda', async () => {
    const changed = { ...a, ...withStepOpened(a, 0, 3000) };
    expect(await progressFingerprint([a, b])).not.toBe(await progressFingerprint([changed, b]));
  });
});

describe('transições de passo e solução', () => {
  it('guardam só o primeiro instante', () => {
    const opened = withStepOpened(emptyProgress(1000), 0, 4000);
    expect(opened.openedSteps).toEqual({ 0: 3000 });
    expect(withStepOpened(opened, 0, 9000)).toBe(opened);

    const solution = withSolutionOpened(opened, 6000);
    expect(solution.solutionOpenedAt).toBe(5000);
    expect(withSolutionOpened(solution, 9000)).toBe(solution);
  });
});
