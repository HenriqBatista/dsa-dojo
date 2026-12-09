"""Executa uma solução de referência em Python contra os casos de teste.

Recebe pelo stdin um JSON {"path", "functionName", "cases"} e escreve no stdout
uma lista JSON com {"got": ...} ou {"error": "Tipo: mensagem"} para cada caso.
Usado só pelo `pnpm validate-content`: nunca executa código de usuário.
"""

import importlib.util
import json
import sys
from typing import Any


def load_function(path: str, name: str) -> Any:
    spec = importlib.util.spec_from_file_location("solution", path)
    if spec is None or spec.loader is None:
        raise ImportError(f"não foi possível carregar {path}")
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    fn = getattr(module, name, None)
    if not callable(fn):
        raise AttributeError(f"a função {name} não existe em {path}")
    return fn


def main() -> None:
    payload: dict[str, Any] = json.load(sys.stdin)
    fn = load_function(payload["path"], payload["functionName"])
    results: list[dict[str, Any]] = []
    for case in payload["cases"]:
        try:
            results.append({"got": fn(*case["input"])})
        except Exception as error:  # um caso com erro não derruba os outros
            results.append({"error": f"{type(error).__name__}: {error}"})
    json.dump(results, sys.stdout)


if __name__ == "__main__":
    main()
