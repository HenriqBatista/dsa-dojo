import { describe, expect, it } from 'vitest';
import { diffValues } from './diff';

describe('diffValues', () => {
  it('não reporta nada quando bate', () => {
    expect(diffValues([1, [2, 3]], [1, [2, 3]], 'exact')).toEqual([]);
  });

  it('desce em arrays de mesmo tamanho e aponta o caminho', () => {
    expect(diffValues([0, [1, 2]], [0, [1, 5]], 'exact')).toEqual([{ path: '[1][1]', expected: 2, got: 5 }]);
  });

  it('reporta o nível inteiro quando os tamanhos diferem', () => {
    expect(diffValues([1, 2], [1, 2, 3], 'exact')).toEqual([{ path: '', expected: [1, 2], got: [1, 2, 3] }]);
  });

  it('desce em objetos de mesmas chaves', () => {
    expect(diffValues({ a: 1, b: [1] }, { a: 1, b: [2] }, 'exact')).toEqual([{ path: '.b[0]', expected: 1, got: 2 }]);
  });

  it('reporta tipos diferentes na raiz', () => {
    expect(diffValues([0, 1], undefined, 'exact')).toEqual([{ path: '', expected: [0, 1], got: undefined }]);
  });

  it('unordered: só a raiz', () => {
    expect(diffValues([1, 2], [2, 1], 'unordered')).toEqual([]);
    expect(diffValues([1, 2], [2, 3], 'unordered')).toHaveLength(1);
  });
});
