/**
 * ListNode, TreeNode e a conversão array ⇄ nó em Python. Mesmo formato de ../helpers/nodes.ts.
 * Fica como string para rodar no Pyodide (dentro do HARNESS_PY) e no harness do `validate-content`.
 */
export const HELPERS_PY = String.raw`
from typing import Any, Optional


class ListNode:
    """Nó de lista ligada."""

    def __init__(self, val: int = 0, next: "Optional[ListNode]" = None) -> None:
        self.val = val
        self.next = next

    def __repr__(self) -> str:
        return f"ListNode({self.val})"


class TreeNode:
    """Nó de árvore binária."""

    def __init__(
        self, val: int = 0, left: "Optional[TreeNode]" = None, right: "Optional[TreeNode]" = None
    ) -> None:
        self.val = val
        self.left = left
        self.right = right

    def __repr__(self) -> str:
        return f"TreeNode({self.val})"


def _as_list(values: Any, helper: str) -> list[Any]:
    if values is None:
        return []
    if not isinstance(values, list):
        raise TypeError(f"Esperava uma lista para montar {helper}, veio {type(values).__name__}")
    return values


def to_list(values: Any) -> Optional[ListNode]:
    """[1, 2, 3] -> 1 -> 2 -> 3; [] -> None."""
    head = None
    for value in reversed(_as_list(values, "ListNode")):
        head = ListNode(value, head)
    return head


def to_tree(values: Any) -> Optional[TreeNode]:
    """Level-order com None nos buracos -> árvore; [] ou [None] -> None."""
    items = _as_list(values, "TreeNode")
    if not items or items[0] is None:
        return None
    root = TreeNode(items[0])
    queue = [root]
    head = 0
    i = 1
    while head < len(queue) and i < len(items):
        node = queue[head]
        head += 1
        if items[i] is not None:
            node.left = TreeNode(items[i])
            queue.append(node.left)
        i += 1
        if i >= len(items):
            break
        if items[i] is not None:
            node.right = TreeNode(items[i])
            queue.append(node.right)
        i += 1
    return root


def _as_node(value: Any, helper: str) -> Any:
    """Aceita a classe ou qualquer objeto com val (o usuário pode montar o nó à mão)."""
    if value is None or hasattr(value, "val"):
        return value
    raise TypeError(f"Esperava {helper} ou None, veio {type(value).__name__}")


def from_list(head: Any) -> list[Any]:
    """1 -> 2 -> 3 -> [1, 2, 3]; None -> []. Um ciclo vira erro em vez de travar."""
    out: list[Any] = []
    seen: set[int] = set()
    node = _as_node(head, "ListNode")
    while node is not None:
        if id(node) in seen:
            raise ValueError("A lista tem um ciclo")
        seen.add(id(node))
        out.append(node.val)
        node = _as_node(getattr(node, "next", None), "ListNode")
    return out


def from_tree(root: Any) -> list[Any]:
    """Árvore -> level-order com None nos buracos, sem os None do fim; None -> []."""
    out: list[Any] = []
    seen: set[int] = set()
    queue = [_as_node(root, "TreeNode")]
    head = 0
    while head < len(queue):
        node = queue[head]
        head += 1
        if node is None:
            out.append(None)
            continue
        if id(node) in seen:
            raise ValueError("A árvore tem um nó repetido (ciclo)")
        seen.add(id(node))
        out.append(node.val)
        queue.append(_as_node(getattr(node, "left", None), "TreeNode"))
        queue.append(_as_node(getattr(node, "right", None), "TreeNode"))
    while out and out[-1] is None:
        out.pop()
    return out


_DECODERS = {"ListNode": to_list, "TreeNode": to_tree}
_ENCODERS = {"ListNode": from_list, "TreeNode": from_tree}
HELPERS = {"ListNode": ListNode, "TreeNode": TreeNode}


def decode_args(args: list[Any], io: Optional[dict[str, Any]]) -> list[Any]:
    """Converte os argumentos serializados nos nós que a função espera."""
    if not io:
        return args
    params = io.get("params") or []
    return [
        _DECODERS[params[i]](arg) if i < len(params) and params[i] else arg
        for i, arg in enumerate(args)
    ]


def encode_result(value: Any, io: Optional[dict[str, Any]]) -> Any:
    """Converte o retorno da função para a forma serializada dos testes."""
    returns = io.get("returns") if io else None
    return _ENCODERS[returns](value) if returns else value
`;
