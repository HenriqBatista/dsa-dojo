import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import type { CaseResult, CompareMode, IoSpec, TestCase } from '../types';
import { executeCases, loadFunction } from './execute';
import { transpileTs } from './transpile';

const twoSumDir = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..', 'content', 'problems', 'two-sum');

function run(source: string, functionName: string, cases: TestCase[], mode: CompareMode = 'exact', io?: IoSpec) {
  const compiled = transpileTs(source, functionName);
  if (!compiled.ok) throw new Error(compiled.error.message);
  const loaded = loadFunction(compiled.code, functionName);
  const results: CaseResult[] = [];
  if (loaded.ok) executeCases(loaded.fn, loaded.console, cases, mode, (r) => results.push(r), io);
  return { loaded, results };
}

describe('executeCases', () => {
  it('a solução do Two Sum passa em todos os casos', () => {
    const source = readFileSync(join(twoSumDir, 'solution.ts'), 'utf8');
    const cases: TestCase[] = JSON.parse(readFileSync(join(twoSumDir, 'tests.json'), 'utf8'));
    const { results } = run(source, 'twoSum', cases);
    expect(results.map((r) => r.status)).toEqual(cases.map(() => 'pass'));
  });

  it('resultado errado vira fail com diff', () => {
    const { results } = run('export function f(): number[] { return [1, 3]; }', 'f', [{ input: [], expected: [1, 2] }]);
    expect(results[0]).toMatchObject({ status: 'fail', got: [1, 3], diff: [{ path: '[1]', expected: 2, got: 3 }] });
  });

  it('erro aponta a linha do código do usuário', () => {
    const source =
      'export function f(n: number): number {\n  const x: number = n;\n  throw new RangeError("ruim " + x);\n}\n';
    const { results } = run(source, 'f', [{ input: [7], expected: 0, hidden: true }]);
    expect(results[0]).toMatchObject({
      status: 'error',
      hidden: true,
      error: { message: 'RangeError: ruim 7', line: 3 },
    });
  });

  it('captura o console por caso e o do topo do módulo', () => {
    const source =
      'console.log("carregou");\nexport function f(n: number) { console.log("n =", n, [n]); console.warn("x"); return n; }';
    const { loaded, results } = run(source, 'f', [
      { input: [1], expected: 1 },
      { input: [2], expected: 2 },
    ]);
    expect(loaded.logs).toEqual([{ level: 'log', text: 'carregou' }]);
    expect(results[1]?.logs).toEqual([
      { level: 'log', text: 'n = 2 [2]' },
      { level: 'warn', text: 'x' },
    ]);
  });

  it('a mutação da entrada não vaza para o próximo caso', () => {
    const input = [[3, 1, 2]];
    const source = 'export function f(a: number[]) { a.sort(); return a[0]; }';
    const { results } = run(source, 'f', [
      { input, expected: 1 },
      { input, expected: 1 },
    ]);
    expect(results.map((r) => r.status)).toEqual(['pass', 'pass']);
    expect(input[0]).toEqual([3, 1, 2]);
  });

  it('import gera erro claro', () => {
    const { loaded } = run('import { x } from "lodash";\nexport function f() { return x; }', 'f', []);
    expect(loaded.ok).toBe(false);
    if (!loaded.ok) expect(loaded.error.message).toContain('imports não são suportados');
  });

  it('função ausente gera erro claro', () => {
    const { loaded } = run('export function g() {}', 'f', []);
    expect(loaded.ok).toBe(false);
    if (!loaded.ok) expect(loaded.error.message).toBe('A função f não foi encontrada');
  });

  it('valor não serializável vira texto e falha', () => {
    const { results } = run('export function f() { return () => 1; }', 'f', [{ input: [], expected: 1 }]);
    expect(results[0]?.status).toBe('fail');
    expect(String(results[0]?.got)).toContain('valor não serializável');
  });
});

describe('helpers ListNode e TreeNode', () => {
  const listIo: IoSpec = { params: ['ListNode'], returns: 'ListNode' };

  it('inverte uma lista: a entrada vira ListNode e o retorno volta a array', () => {
    const source = `export function reverse(head: ListNode | null): ListNode | null {
  let prev: ListNode | null = null;
  while (head) {
    const next = head.next;
    head.next = prev;
    prev = head;
    head = next;
  }
  return prev;
}`;
    const cases: TestCase[] = [
      { input: [[1, 2, 3]], expected: [3, 2, 1] },
      { input: [[]], expected: [] },
    ];
    const { results } = run(source, 'reverse', cases, 'exact', listIo);
    expect(results.map((r) => r.status)).toEqual(['pass', 'pass']);
    expect(results[0]?.got).toEqual([3, 2, 1]);
  });

  it('o usuário pode criar nós com new ListNode', () => {
    const source = 'export function make(n: number): ListNode | null { return new ListNode(n, new ListNode(n + 1)); }';
    const { results } = run(source, 'make', [{ input: [4], expected: [4, 5] }], 'exact', {
      params: [null],
      returns: 'ListNode',
    });
    expect(results[0]?.status).toBe('pass');
  });

  it('espelha uma árvore', () => {
    const source = `export function mirror(root: TreeNode | null): TreeNode | null {
  if (!root) return null;
  [root.left, root.right] = [mirror(root.right), mirror(root.left)];
  return root;
}`;
    const { results } = run(
      source,
      'mirror',
      [{ input: [[4, 2, 7, 1, 3]], expected: [4, 7, 2, null, null, 3, 1] }],
      'exact',
      {
        params: ['TreeNode'],
        returns: 'TreeNode',
      },
    );
    expect(results[0]).toMatchObject({ status: 'pass', got: [4, 7, 2, null, null, 3, 1] });
  });

  it('o usuário pode declarar a própria class ListNode, e a linha do erro continua certa', () => {
    const source = `class ListNode {
  constructor(public val: number, public next: ListNode | null = null) {}
}
const TreeNode = null;
export function f(n: number): ListNode | null {
  if (n < 0) throw new RangeError('negativo');
  return new ListNode(n);
}`;
    const cases: TestCase[] = [
      { input: [1], expected: [1] },
      { input: [-1], expected: [] },
    ];
    const { loaded, results } = run(source, 'f', cases, 'exact', { params: [null], returns: 'ListNode' });
    expect(loaded.ok).toBe(true);
    expect(results[0]?.status).toBe('pass');
    expect(results[1]).toMatchObject({ status: 'error', error: { message: 'RangeError: negativo', line: 6 } });
  });

  it('função sem return falha mesmo quando o esperado é vazio', () => {
    const source = 'export function f(head: ListNode | null) {}';
    const { results } = run(source, 'f', [{ input: [[]], expected: [] }], 'exact', listIo);
    expect(results[0]?.status).toBe('fail');
  });

  it('retornar uma lista com ciclo vira erro, sem travar', () => {
    const source = 'export function loop(head: ListNode | null) { if (head) head.next = head; return head; }';
    const { results } = run(source, 'loop', [{ input: [[1]], expected: [1] }], 'exact', listIo);
    expect(results[0]).toMatchObject({ status: 'error', error: { message: 'Error: A lista tem um ciclo' } });
  });
});
