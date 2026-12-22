// Classes ListNode e TreeNode e a conversão entre elas e a forma serializada dos testes (array).
// Lista: [1, 2, 3] ⇄ 1 → 2 → 3. Árvore: level-order com null nos buracos ([3, 9, 20, null, null, 15, 7]).
// Nas duas, [] ⇄ null. O equivalente em Python fica em ../py/helpers.ts (HELPERS_PY).
import type { HelperName, IoSpec } from '../types';

export class ListNode {
  val: number;
  next: ListNode | null;
  constructor(val = 0, next: ListNode | null = null) {
    this.val = val;
    this.next = next;
  }
}

export class TreeNode {
  val: number;
  left: TreeNode | null;
  right: TreeNode | null;
  constructor(val = 0, left: TreeNode | null = null, right: TreeNode | null = null) {
    this.val = val;
    this.left = left;
    this.right = right;
  }
}

function describe(value: unknown): string {
  if (value === null) return 'null';
  if (Array.isArray(value)) return 'array';
  return typeof value;
}

function asArray(value: unknown, helper: HelperName): unknown[] {
  if (value === null) return [];
  if (!Array.isArray(value)) throw new TypeError(`Esperava um array para montar ${helper}, veio ${describe(value)}`);
  return value;
}

/** [1, 2, 3] → 1 → 2 → 3; [] → null. */
export function toList(values: unknown): ListNode | null {
  const items = asArray(values, 'ListNode');
  let head: ListNode | null = null;
  for (let i = items.length - 1; i >= 0; i--) head = new ListNode(items[i] as number, head);
  return head;
}

/** Level-order com null nos buracos → árvore; [] ou [null] → null. */
export function toTree(values: unknown): TreeNode | null {
  const items = asArray(values, 'TreeNode');
  if (items.length === 0 || items[0] === null) return null;
  const root = new TreeNode(items[0] as number);
  const queue: TreeNode[] = [root];
  let head = 0;
  let i = 1;
  while (head < queue.length && i < items.length) {
    const node = queue[head++] as TreeNode;
    const left = items[i++];
    if (left !== null && left !== undefined) {
      node.left = new TreeNode(left as number);
      queue.push(node.left);
    }
    if (i >= items.length) break;
    const right = items[i++];
    if (right !== null && right !== undefined) {
      node.right = new TreeNode(right as number);
      queue.push(node.right);
    }
  }
  return root;
}

interface NodeLike {
  val: unknown;
  [key: string]: unknown;
}

/** Aceita a classe ou qualquer objeto com `val` (o usuário pode montar o nó à mão). */
function asNode(value: unknown, helper: HelperName): NodeLike | null {
  if (value === null || value === undefined) return null;
  if (typeof value === 'object' && 'val' in value) return value as NodeLike;
  throw new TypeError(`Esperava ${helper} ou null, veio ${describe(value)}`);
}

/** 1 → 2 → 3 → [1, 2, 3]; null → []. Um ciclo vira erro em vez de travar. */
export function fromList(head: unknown): unknown[] {
  const out: unknown[] = [];
  const seen = new Set<NodeLike>();
  for (let node = asNode(head, 'ListNode'); node; node = asNode(node.next, 'ListNode')) {
    if (seen.has(node)) throw new Error('A lista tem um ciclo');
    seen.add(node);
    out.push(node.val);
  }
  return out;
}

/** Árvore → level-order com null nos buracos, sem os null do fim; null → []. */
export function fromTree(root: unknown): unknown[] {
  const out: unknown[] = [];
  const seen = new Set<NodeLike>();
  const queue: (NodeLike | null)[] = [asNode(root, 'TreeNode')];
  for (let head = 0; head < queue.length; head++) {
    const node = queue[head] ?? null;
    if (!node) {
      out.push(null);
      continue;
    }
    if (seen.has(node)) throw new Error('A árvore tem um nó repetido (ciclo)');
    seen.add(node);
    out.push(node.val);
    queue.push(asNode(node.left, 'TreeNode'), asNode(node.right, 'TreeNode'));
  }
  while (out.length && out[out.length - 1] === null) out.pop();
  return out;
}

const decoders: Record<HelperName, (value: unknown) => unknown> = { ListNode: toList, TreeNode: toTree };
const encoders: Record<HelperName, (value: unknown) => unknown> = { ListNode: fromList, TreeNode: fromTree };

/** Converte os argumentos serializados nos nós que a função espera. */
export function decodeArgs(args: unknown[], io: IoSpec | undefined): unknown[] {
  if (!io) return args;
  return args.map((arg, i) => {
    const helper = io.params[i];
    return helper ? decoders[helper](arg) : arg;
  });
}

/**
 * Converte o retorno da função para a forma serializada dos testes. `undefined` passa direto: é uma
 * função sem `return`, e virar [] faria o caso passar quando o esperado é vazio.
 */
export function encodeResult(value: unknown, io: IoSpec | undefined): unknown {
  return io?.returns && value !== undefined ? encoders[io.returns](value) : value;
}
