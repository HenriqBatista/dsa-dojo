import type { PatternSlug } from './schema';

// Nome exibido de cada padrão. Os nomes de padrões ficam em inglês (ver AGENTS.md).
export const patternNames: Record<PatternSlug, string> = {
  'arrays-hashing': 'Arrays & Hashing',
  'two-pointers': 'Two Pointers',
  'sliding-window': 'Sliding Window',
  stack: 'Stack',
  'binary-search': 'Binary Search',
  'linked-list': 'Linked List',
};

export const difficultyNames = {
  easy: 'Fácil',
  medium: 'Média',
  hard: 'Difícil',
} as const;
