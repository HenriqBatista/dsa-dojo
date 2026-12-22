"""Executa uma solução de referência em Python contra os casos de teste.

Recebe pelo stdin um JSON {"path", "functionName", "cases", "helpers", "io"} e escreve
no stdout uma lista JSON com {"got": ...} ou {"error": "Tipo: mensagem"} para cada caso.
"helpers" é o código em Python do ListNode, do TreeNode e da conversão array <-> nó
(o HELPERS_PY do runner); "io" diz o que converter (null = nada).
Usado só pelo `pnpm validate-content`: nunca executa código de usuário.
"""

import importlib.util
import json
import sys
from typing import Any


def load_helpers(source: str) -> dict[str, Any]:
    namespace: dict[str, Any] = {}
    exec(source, namespace)
    return namespace


def load_function(path: str, name: str, helpers: dict[str, Any]) -> Any:
    spec = importlib.util.spec_from_file_location("solution", path)
    if spec is None or spec.loader is None:
        raise ImportError(f"não foi possível carregar {path}")
    module = importlib.util.module_from_spec(spec)
    # ListNode e TreeNode ficam disponíveis sem import, como no editor.
    for helper_name, helper in helpers["HELPERS"].items():
        setattr(module, helper_name, helper)
    spec.loader.exec_module(module)
    fn = getattr(module, name, None)
    if not callable(fn):
        raise AttributeError(f"a função {name} não existe em {path}")
    return fn


def main() -> None:
    payload: dict[str, Any] = json.load(sys.stdin)
    helpers = load_helpers(payload["helpers"])
    decode_args, encode_result = helpers["decode_args"], helpers["encode_result"]
    io = payload.get("io")
    fn = load_function(payload["path"], payload["functionName"], helpers)
    results: list[dict[str, Any]] = []
    for case in payload["cases"]:
        try:
            results.append({"got": encode_result(fn(*decode_args(case["input"], io)), io)})
        except Exception as error:  # um caso com erro não derruba os outros
            results.append({"error": f"{type(error).__name__}: {error}"})
    json.dump(results, sys.stdout)


if __name__ == "__main__":
    main()
