import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadPyodide } from 'pyodide';
import { beforeAll, describe, expect, it } from 'vitest';
import type { IoSpec, TestCase } from '../types';
import { createPythonEngine, type PythonEngine } from './engine';

// Pyodide real em Node, carregado do node_modules (sem rede).
const twoSumDir = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..', 'content', 'problems', 'two-sum');
let engine: PythonEngine;

beforeAll(async () => {
  // Em Node (e no Vitest) o Pyodide não acha os próprios arquivos sozinho: o indexURL é explícito.
  const indexURL = `${dirname(createRequire(import.meta.url).resolve('pyodide/package.json'))}/`;
  engine = createPythonEngine(await loadPyodide({ indexURL }));
}, 120_000);

function run(code: string, name: string, cases: TestCase[], io?: IoSpec) {
  const loaded = engine.load(code, name, io);
  return { loaded, results: loaded.ok ? cases.map((c, i) => engine.runCase(c, i, 'exact')) : [] };
}

describe('engine de Python', () => {
  it('a solução do Two Sum passa em todos os casos', () => {
    const cases: TestCase[] = JSON.parse(readFileSync(join(twoSumDir, 'tests.json'), 'utf8'));
    const { results } = run(readFileSync(join(twoSumDir, 'solution.py'), 'utf8'), 'two_sum', cases);
    expect(results.map((r) => r.status)).toEqual(cases.map(() => 'pass'));
  });

  it('resultado errado vira fail com diff (tupla vira lista)', () => {
    const { results } = run('def f():\n    return (1, 3)\n', 'f', [{ input: [], expected: [1, 2] }]);
    expect(results[0]).toMatchObject({ status: 'fail', got: [1, 3], diff: [{ path: '[1]', expected: 2, got: 3 }] });
  });

  it('erro aponta a linha do código do usuário', () => {
    const code = 'def f(n: int) -> int:\n    x = n\n    raise ValueError(f"ruim {x}")\n';
    const { results } = run(code, 'f', [{ input: [7], expected: 0, hidden: true }]);
    expect(results[0]).toMatchObject({
      status: 'error',
      hidden: true,
      error: { message: 'ValueError: ruim 7', line: 3 },
    });
  });

  it('erro de sintaxe volta no load com a linha', () => {
    const { loaded } = run('x = 1\ndef f(:\n    pass\n', 'f', []);
    expect(loaded).toMatchObject({ ok: false, error: { line: 2 } });
    if (!loaded.ok) expect(loaded.error.message).toContain('SyntaxError');
  });

  it('captura o print por caso, o stderr e o do topo do módulo', () => {
    const code =
      'import sys\nprint("carregou")\ndef f(n):\n    print("n =", n, [n])\n    print("ops", file=sys.stderr)\n    return n\n';
    const { loaded, results } = run(code, 'f', [
      { input: [1], expected: 1 },
      { input: [2], expected: 2 },
    ]);
    expect(loaded.logs).toEqual([{ level: 'log', text: 'carregou' }]);
    expect(results[1]?.logs).toEqual([
      { level: 'log', text: 'n = 2 [2]' },
      { level: 'error', text: 'ops' },
    ]);
  });

  it('valor não serializável vira texto e falha', () => {
    const { results } = run('def f():\n    return {1, 2}\n', 'f', [{ input: [], expected: [1, 2] }]);
    expect(results[0]?.status).toBe('fail');
    expect(String(results[0]?.got)).toContain('valor não serializável');
  });

  it('globais de uma execução não aparecem na seguinte', () => {
    run('segredo = 42\ndef f():\n    return segredo\n', 'f', []);
    const { results } = run('def f():\n    return segredo\n', 'f', [{ input: [], expected: 42 }]);
    expect(results[0]?.error?.message).toContain('NameError');
  });

  it('função ausente gera erro claro', () => {
    const { loaded } = run('def g():\n    pass\n', 'f', []);
    expect(loaded).toEqual({ ok: false, error: { message: 'A função f não foi encontrada' }, logs: [] });
  });
});

describe('helpers ListNode e TreeNode em Python', () => {
  const listIo: IoSpec = { params: ['ListNode'], returns: 'ListNode' };

  it('inverte uma lista: a entrada vira ListNode e o retorno volta a lista', () => {
    const code =
      'def reverse(head: ListNode | None) -> ListNode | None:\n    prev = None\n    while head:\n        head.next, prev, head = prev, head, head.next\n    return prev\n';
    const { results } = run(
      code,
      'reverse',
      [
        { input: [[1, 2, 3]], expected: [3, 2, 1] },
        { input: [[]], expected: [] },
      ],
      listIo,
    );
    expect(results.map((r) => r.status)).toEqual(['pass', 'pass']);
    expect(results[0]?.got).toEqual([3, 2, 1]);
  });

  it('o usuário pode criar nós com ListNode(...)', () => {
    const code = 'def make(n):\n    return ListNode(n, ListNode(n + 1))\n';
    const { results } = run(code, 'make', [{ input: [4], expected: [4, 5] }], { params: [null], returns: 'ListNode' });
    expect(results[0]?.status).toBe('pass');
  });

  it('espelha uma árvore', () => {
    const code =
      'def mirror(root):\n    if root is None:\n        return None\n    root.left, root.right = mirror(root.right), mirror(root.left)\n    return root\n';
    const { results } = run(code, 'mirror', [{ input: [[4, 2, 7, 1, 3]], expected: [4, 7, 2, null, null, 3, 1] }], {
      params: ['TreeNode'],
      returns: 'TreeNode',
    });
    expect(results[0]).toMatchObject({ status: 'pass', got: [4, 7, 2, null, null, 3, 1] });
  });

  it('retornar uma lista com ciclo vira erro, sem travar', () => {
    const code = 'def loop(head):\n    head.next = head\n    return head\n';
    const { results } = run(code, 'loop', [{ input: [[1]], expected: [1] }], listIo);
    expect(results[0]).toMatchObject({ status: 'error', error: { message: 'ValueError: A lista tem um ciclo' } });
  });

  it('alterar as classes numa execução não afeta a seguinte', () => {
    const broken =
      'def broken(self, *args):\n    raise RuntimeError("quebrado")\nListNode.__init__ = broken\nListNode.__lt__ = lambda a, b: a.val < b.val\ndef f(head):\n    return head\n';
    const first = run(broken, 'f', [{ input: [[1]], expected: [1] }], listIo);
    expect(first.results[0]?.error?.message).toContain('quebrado');

    const code = 'def f(head):\n    return ListNode(1) < ListNode(2)\n';
    const second = run(code, 'f', [{ input: [[1]], expected: [1] }], listIo);
    expect(second.results[0]?.error?.message).toContain('TypeError');

    const third = run('def f(head):\n    return head\n', 'f', [{ input: [[1]], expected: [1] }], listIo);
    expect(third.results[0]?.status).toBe('pass');
  });

  it('sem io, a entrada continua JSON puro', () => {
    const { results } = run('def f(xs):\n    return xs\n', 'f', [{ input: [[1, 2]], expected: [1, 2] }]);
    expect(results[0]?.status).toBe('pass');
  });
});
