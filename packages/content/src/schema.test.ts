import { describe, expect, it } from 'vitest';
import { problemMetaSchema } from './schema';

describe('problemMetaSchema', () => {
  it('aplica defaults e rejeita padrão desconhecido', () => {
    const base = {
      slug: 'two-sum',
      title: 'Two Sum',
      pattern: 'arrays-hashing',
      difficulty: 'easy',
      functionName: { ts: 'twoSum', py: 'two_sum' },
      signature: {
        ts: 'twoSum(nums: number[], target: number): number[]',
        py: 'two_sum(nums: list[int], target: int) -> list[int]',
      },
      order: 1,
    };
    const parsed = problemMetaSchema.parse(base);
    expect(parsed.compare).toBe('exact');
    expect(parsed.helpers).toEqual([]);
    expect(() => problemMetaSchema.parse({ ...base, pattern: 'magic' })).toThrow();
  });
});
