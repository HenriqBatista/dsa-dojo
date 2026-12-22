import { z } from 'zod';

export const patternSlugs = [
  'arrays-hashing',
  'two-pointers',
  'sliding-window',
  'stack',
  'binary-search',
  'linked-list',
] as const;

const helperSchema = z.enum(['ListNode', 'TreeNode']);

/**
 * Quais argumentos (`params`, na ordem do `input`) e qual retorno são ListNode/TreeNode. Nos testes
 * eles ficam serializados em array; o runner converte. `null` = JSON puro.
 */
export const ioSchema = z.object({
  params: z.array(helperSchema.nullable()),
  returns: helperSchema.nullable(),
});

export const problemMetaSchema = z
  .object({
    slug: z.string().regex(/^[a-z0-9-]+$/),
    title: z.string().min(1),
    pattern: z.enum(patternSlugs),
    difficulty: z.enum(['easy', 'medium', 'hard']),
    functionName: z.object({ ts: z.string(), py: z.string() }),
    signature: z.object({ ts: z.string(), py: z.string() }),
    compare: z.enum(['exact', 'unordered', 'float']).default('exact'),
    helpers: z.array(helperSchema).default([]),
    io: ioSchema.optional(),
    order: z.number().int().nonnegative(),
  })
  .refine(
    (meta) =>
      [...(meta.io?.params ?? []), meta.io?.returns ?? null].every((h) => h === null || meta.helpers.includes(h)),
    { message: 'todo tipo usado em io precisa estar em helpers', path: ['io'] },
  );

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
export type ProblemIo = z.infer<typeof ioSchema>;
export type TestCase = z.infer<typeof testsSchema>[number];
