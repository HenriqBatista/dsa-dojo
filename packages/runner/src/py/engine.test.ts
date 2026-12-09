import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadPyodide } from 'pyodide';
import { beforeAll, describe, expect, it } from 'vitest';
import type { TestCase } from '../types';
import { createPythonEngine, type PythonEngine } from './engine';

// Pyodide real em Node, carregado do node_modules (sem rede).
const twoSumDir = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..', 'content', 'problems', 'two-sum');
let engine: PythonEngine;

beforeAll(async () => {
  // Em Node (e no Vitest) o Pyodide não acha os próprios arquivos sozinho: o indexURL é explícito.
  const indexURL = `${dirname(createRequire(import.meta.url).resolve('pyodide/package.json'))}/`;
  engine = createPythonEngine(await loadPyodide({ indexURL }));
}, 120_000);

function run(code: string, name: string, cases: TestCase[]) {
  const loaded = engine.load(code, name);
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
