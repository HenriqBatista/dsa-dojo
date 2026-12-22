import { describe, expect, it } from 'vitest';
import { decodeArgs, encodeResult, fromList, fromTree, ListNode, TreeNode, toList, toTree } from './nodes';

describe('lista ligada', () => {
  it('ida e volta preserva os valores', () => {
    const head = toList([1, 2, 3]);
    expect(head?.val).toBe(1);
    expect(head?.next?.next?.val).toBe(3);
    expect(head?.next?.next?.next).toBeNull();
    expect(fromList(head)).toEqual([1, 2, 3]);
  });

  it('[] e null viram null, e null volta como []', () => {
    expect(toList([])).toBeNull();
    expect(toList(null)).toBeNull();
    expect(fromList(null)).toEqual([]);
  });

  it('um só nó', () => {
    expect(fromList(toList([7]))).toEqual([7]);
  });

  it('aceita nó montado à mão, sem a classe', () => {
    expect(fromList({ val: 1, next: { val: 2, next: null } })).toEqual([1, 2]);
  });

  it('ciclo vira erro em vez de travar', () => {
    const a = new ListNode(1, new ListNode(2));
    if (a.next) a.next.next = a;
    expect(() => fromList(a)).toThrow('A lista tem um ciclo');
  });

  it('entrada que não é array vira erro claro', () => {
    expect(() => toList(5)).toThrow('Esperava um array para montar ListNode');
    expect(() => fromList(5)).toThrow('Esperava ListNode ou null');
  });
});

describe('árvore binária', () => {
  it('ida e volta com buracos', () => {
    const values = [3, 9, 20, null, null, 15, 7];
    const root = toTree(values);
    expect(root?.left?.val).toBe(9);
    expect(root?.left?.left).toBeNull();
    expect(root?.right?.left?.val).toBe(15);
    expect(fromTree(root)).toEqual(values);
  });

  it('corta os null do fim', () => {
    const root = new TreeNode(1, new TreeNode(2));
    expect(fromTree(root)).toEqual([1, 2]);
    expect(fromTree(toTree([1, null, 2, null, null]))).toEqual([1, null, 2]);
  });

  it('árvore torta (só à direita)', () => {
    const values = [1, null, 2, null, 3];
    expect(fromTree(toTree(values))).toEqual(values);
  });

  it('[], [null] e null viram null, e null volta como []', () => {
    expect(toTree([])).toBeNull();
    expect(toTree([null])).toBeNull();
    expect(fromTree(null)).toEqual([]);
  });

  it('nó repetido vira erro', () => {
    const child = new TreeNode(2);
    expect(() => fromTree(new TreeNode(1, child, child))).toThrow('nó repetido');
  });
});

describe('decodeArgs e encodeResult', () => {
  const io = { params: ['ListNode' as const, null], returns: 'ListNode' as const };

  it('convertem só o que o io pede', () => {
    const args = decodeArgs(
      [
        [1, 2],
        [3, 4],
      ],
      io,
    );
    expect(args[0]).toBeInstanceOf(ListNode);
    expect(args[1]).toEqual([3, 4]);
    expect(encodeResult(args[0], io)).toEqual([1, 2]);
  });

  it('sem io, nada muda', () => {
    const args = [[1, 2]];
    expect(decodeArgs(args, undefined)).toBe(args);
    expect(encodeResult([1], undefined)).toEqual([1]);
  });

  it('undefined (função sem return) não vira [], mas null vira', () => {
    expect(encodeResult(undefined, io)).toBeUndefined();
    expect(encodeResult(null, io)).toEqual([]);
  });

  it('retorno JSON puro quando returns é null', () => {
    expect(encodeResult(3, { params: ['TreeNode'], returns: null })).toBe(3);
  });
});
