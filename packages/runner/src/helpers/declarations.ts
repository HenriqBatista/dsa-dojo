/**
 * Declarações de tipo das classes auxiliares, para o editor (Monaco) não acusar `ListNode` e
 * `TreeNode` como indefinidos. Precisam bater com as classes de ./nodes.ts.
 */
export const HELPERS_TS_DECLARATIONS = `
/** Nó de lista ligada. */
declare class ListNode {
  val: number;
  next: ListNode | null;
  constructor(val?: number, next?: ListNode | null);
}

/** Nó de árvore binária. */
declare class TreeNode {
  val: number;
  left: TreeNode | null;
  right: TreeNode | null;
  constructor(val?: number, left?: TreeNode | null, right?: TreeNode | null);
}
`;
