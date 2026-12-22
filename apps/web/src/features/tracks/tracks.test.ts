import { patternSlugs } from '@dsa-dojo/content';
import { describe, expect, it } from 'vitest';
import { groupByTrack, type TrackProblem } from './tracks';

function problem(slug: string, overrides: Partial<TrackProblem> = {}): TrackProblem {
  return { slug, title: slug, pattern: 'stack', difficulty: 'easy', order: 1, ...overrides };
}

function track(problems: TrackProblem[], lessons: Parameters<typeof groupByTrack>[1] = []) {
  const found = groupByTrack(problems, lessons).find((t) => t.pattern === 'stack');
  if (!found) throw new Error('trilha não encontrada');
  return found;
}

describe('groupByTrack', () => {
  it('devolve todas as trilhas na ordem de estudo', () => {
    expect(groupByTrack([], []).map((t) => t.pattern)).toEqual([...patternSlugs]);
  });

  it('ordena por dificuldade e desempata pelo order', () => {
    const { problems } = track([
      problem('hard', { difficulty: 'hard', order: 1 }),
      problem('medium', { difficulty: 'medium', order: 2 }),
      problem('easy-b', { order: 9 }),
      problem('easy-a', { order: 3 }),
    ]);
    expect(problems.map((p) => p.slug)).toEqual(['easy-a', 'easy-b', 'medium', 'hard']);
  });

  it('só inclui os problemas do próprio padrão', () => {
    const { problems } = track([problem('mine'), problem('other', { pattern: 'two-pointers' })]);
    expect(problems.map((p) => p.slug)).toEqual(['mine']);
  });

  it('sem lição nem problema, a trilha não está disponível', () => {
    expect(track([])).toMatchObject({ available: false, hasLesson: false, problems: [] });
  });

  it('só com lição ou só com problema, a trilha está disponível', () => {
    expect(track([], ['stack'])).toMatchObject({ available: true, hasLesson: true });
    expect(track([problem('mine')])).toMatchObject({ available: true, hasLesson: false });
  });
});
