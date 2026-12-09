import { z } from 'zod';

export const patternSlugs = [
  'arrays-hashing',
  'two-pointers',
  'sliding-window',
  'stack',
  'binary-search',
  'linked-list',
] as const;

export const problemMetaSchema = z.object({
  slug: z.string().regex(/^[a-z0-9-]+$/),
  title: z.string().min(1),
  pattern: z.enum(patternSlugs),
  difficulty: z.enum(['easy', 'medium', 'hard']),
  functionName: z.object({ ts: z.string(), py: z.string() }),
  signature: z.object({ ts: z.string(), py: z.string() }),
  compare: z.enum(['exact', 'unordered', 'float']).default('exact'),
  helpers: z.array(z.enum(['ListNode', 'TreeNode'])).default([]),
  order: z.number().int().nonnegative(),
});

export const testsSchema = z
  .array(
    z.object({
      input: z.array(z.unknown()),
      expected: z.unknown(),
      hidden: z.boolean().optional(),
    }),
  )
  .min(1);

export type PatternSlug = (typeof patternSlugs)[number];
export type ProblemMeta = z.infer<typeof problemMetaSchema>;
export type TestCase = z.infer<typeof testsSchema>[number];
