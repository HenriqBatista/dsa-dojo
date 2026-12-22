import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { IoSpec } from '@dsa-dojo/runner';
import { afterAll, describe, expect, it } from 'vitest';
import { checkResults, describeFailure, runPyReference, runTsReference } from './reference';
import { type TestCase, testsSchema } from './schema';

const twoSumDir = join(dirname(fileURLToPath(import.meta.url)), '..', 'problems', 'two-sum');
const twoSumCases = testsSchema.parse(JSON.parse(readFileSync(join(twoSumDir, 'tests.json'), 'utf8')));

describe('checkResults', () => {
  const cases: TestCase[] = [
    { input: [1], expected: [1, 2] },
    { input: [2], expected: [3], hidden: true },
  ];

  it('não acusa nada quando tudo bate', () => {
    expect(checkResults([{ got: [1, 2] }, { got: [3] }], cases, 'exact')).toEqual([]);
  });

  it('acusa resultado errado e erro, com o caso e se é oculto', () => {
    const failures = checkResults([{ got: [2, 1] }, { error: 'TypeError: x' }], cases, 'exact');
    expect(failures.map((f) => [f.index, f.hidden])).toEqual([
      [0, false],
      [1, true],
    ]);
    expect(failures.map(describeFailure)[0]).toBe('caso 1: esperado [1,2], obtido [2,1]');
    expect(failures.map(describeFailure)[1]).toBe('caso 2 (oculto): esperado [3], erro TypeError: x');
  });

  it('respeita o modo unordered', () => {
    expect(checkResults([{ got: [2, 1] }, { got: [3] }], cases, 'unordered')).toEqual([]);
  });
});

describe('soluções de referência do Two Sum', () => {
  it('passam em todos os casos em TS', async () => {
    const results = await runTsReference(twoSumDir, 'twoSum', twoSumCases);
    expect(checkResults(results, twoSumCases, 'exact')).toEqual([]);
  });

  it('passam em todos os casos em Python', () => {
    const results = runPyReference(twoSumDir, 'two_sum', twoSumCases);
    expect(checkResults(results, twoSumCases, 'exact')).toEqual([]);
  });
});

describe('solução errada', () => {
  const dir = mkdtempSync(join(tmpdir(), 'dsa-dojo-ref-'));
  writeFileSync(join(dir, 'solution.ts'), 'export function double(n: number): number { return n * 3; }\n');
  writeFileSync(
    join(dir, 'solution.py'),
    'def double(n: int) -> int:\n    if n < 0:\n        raise ValueError("negativo")\n    return n * 3\n',
  );
  const cases: TestCase[] = [
    { input: [0], expected: 0 },
    { input: [2], expected: 4 },
    { input: [-1], expected: -2 },
  ];
  afterAll(() => rmSync(dir, { recursive: true, force: true }));

  it('é detectada em TS', async () => {
    const failures = checkResults(await runTsReference(dir, 'double', cases), cases, 'exact');
    expect(failures.map((f) => f.index)).toEqual([1, 2]);
  });

  it('é detectada em Python, inclusive com exceção num caso', () => {
    const failures = checkResults(runPyReference(dir, 'double', cases), cases, 'exact');
    expect(failures.map((f) => f.index)).toEqual([1, 2]);
    expect(failures[1]?.result).toEqual({ error: 'ValueError: negativo' });
  });

  it('falha com mensagem clara se a função não existe', async () => {
    await expect(runTsReference(dir, 'triple', cases)).rejects.toThrow('não exporta a função triple');
    expect(() => runPyReference(dir, 'triple', cases)).toThrow('a função triple não existe');
  });
});

describe('solução com ListNode', () => {
  const dir = mkdtempSync(join(tmpdir(), 'dsa-dojo-ref-list-'));
  writeFileSync(
    join(dir, 'solution.ts'),
    [
      'export function reverseList(head: ListNode | null, k: number): ListNode | null {',
      '  let prev: ListNode | null = null;',
      '  while (head) {',
      '    const next = head.next;',
      '    head.next = prev;',
      '    prev = head;',
      '    head = next;',
      '  }',
      '  return k < 0 ? new ListNode(k, prev) : prev;',
      '}',
      '',
    ].join('\n'),
  );
  writeFileSync(
    join(dir, 'solution.py'),
    [
      'def reverse_list(head: "ListNode | None", k: int) -> "ListNode | None":',
      '    prev = None',
      '    while head:',
      '        head.next, prev, head = prev, head, head.next',
      '    return ListNode(k, prev) if k < 0 else prev',
      '',
    ].join('\n'),
  );
  const io: IoSpec = { params: ['ListNode', null], returns: 'ListNode' };
  const cases: TestCase[] = [
    { input: [[1, 2, 3], 0], expected: [3, 2, 1] },
    { input: [[], 0], expected: [] },
    { input: [[5], -1], expected: [-1, 5] },
  ];
  afterAll(() => rmSync(dir, { recursive: true, force: true }));

  it('converte entrada e saída em TS', async () => {
    expect(checkResults(await runTsReference(dir, 'reverseList', cases, io), cases, 'exact')).toEqual([]);
  });

  it('converte entrada e saída em Python', () => {
    expect(checkResults(runPyReference(dir, 'reverse_list', cases, io), cases, 'exact')).toEqual([]);
  });
});
