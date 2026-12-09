import { describe, expect, it } from 'vitest';
import { transpileTs } from './transpile';

describe('transpileTs', () => {
  it('remove os tipos e preserva as linhas', () => {
    const result = transpileTs('export function f(n: number): number {\n  return n;\n}\n', 'f');
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.code).not.toContain(': number');
    expect(result.code.split('\n')[1]).toContain('return n;');
  });

  it('exporta a função mesmo sem export', () => {
    const result = transpileTs('function f() { return 1; }', 'f');
    expect(result.ok && result.code).toContain('exports.f = f');
  });

  it('erro de sintaxe vem com a linha', () => {
    expect(transpileTs('const a = 1;\nfunction f( {\n', 'f')).toEqual({
      ok: false,
      error: { message: expect.stringContaining('Erro de sintaxe'), line: 3 },
    });
  });

  it('rejeita nome de função inválido', () => {
    const result = transpileTs('function f() {}', 'f; alert(1)');
    expect(result.ok).toBe(false);
  });
});
