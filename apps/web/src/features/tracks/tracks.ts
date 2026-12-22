import { type PatternSlug, type ProblemMeta, patternNames, patternSlugs } from '@dsa-dojo/content';

export type TrackProblem = Pick<ProblemMeta, 'slug' | 'title' | 'pattern' | 'difficulty' | 'order'>;

export type Track = {
  pattern: PatternSlug;
  name: string;
  /** Em ordem de dificuldade e, no empate, pelo `order` do meta.json. */
  problems: TrackProblem[];
  hasLesson: boolean;
  /** Tem lição ou problema. As outras aparecem como "Em preparação", sem link. */
  available: boolean;
};

const difficultyRank: Record<ProblemMeta['difficulty'], number> = { easy: 0, medium: 1, hard: 2 };

/** Todas as trilhas, na ordem de estudo (`patternSlugs`), inclusive as que ainda não têm conteúdo. */
export function groupByTrack(problems: TrackProblem[], patternsWithLesson: PatternSlug[]): Track[] {
  return patternSlugs.map((pattern) => {
    const own = problems
      .filter((problem) => problem.pattern === pattern)
      .sort((a, b) => difficultyRank[a.difficulty] - difficultyRank[b.difficulty] || a.order - b.order);
    const hasLesson = patternsWithLesson.includes(pattern);
    return {
      pattern,
      name: patternNames[pattern],
      problems: own,
      hasLesson,
      available: hasLesson || own.length > 0,
    };
  });
}
