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

  it('aceita io com os helpers declarados e rejeita tipo fora de helpers', () => {
    const base = {
      slug: 'reverse-list',
      title: 'Reverse List',
      pattern: 'linked-list',
      difficulty: 'easy',
      functionName: { ts: 'reverseList', py: 'reverse_list' },
      signature: { ts: 'reverseList(head: ListNode | null): ListNode | null', py: 'reverse_list(head)' },
      order: 1,
    };
    const io = { params: ['ListNode'], returns: 'ListNode' };
    expect(problemMetaSchema.parse({ ...base, helpers: ['ListNode'], io }).io).toEqual(io);
    expect(() => problemMetaSchema.parse({ ...base, io })).toThrow('todo tipo usado em io precisa estar em helpers');
    expect(() =>
      problemMetaSchema.parse({ ...base, helpers: ['ListNode'], io: { params: ['Graph'], returns: null } }),
    ).toThrow();
  });
});
