import { HELPERS_PY } from './helpers';

/**
 * Harness em Python que roda dentro do Pyodide. Fica como string para não depender de um loader
 * de `.py` no bundler. `load` e `run_case` devolvem JSON; a comparação é feita no lado JS.
 * Os helpers (ListNode, TreeNode e a conversão array ⇄ nó) vão como texto e são executados a cada
 * `load`: o Worker continua vivo entre execuções, e uma alteração nas classes não pode vazar.
 */
export const HARNESS_PY = String.raw`
import json
import sys
import time
import traceback
from typing import Any

FILENAME = "solution.py"
MAX_LINES = 200
# O JSON.stringify do lado JS gera um literal de string que também é válido em Python.
_HELPERS_CODE = compile(${JSON.stringify(HELPERS_PY)}, "helpers.py", "exec")
_fn: Any = None
_io: Any = None
_helpers: dict[str, Any] = {}


class _Sink:
    def __init__(self) -> None:
        self.lines: list[dict[str, str]] = []
        self.dropped = 0

    def add(self, level: str, text: str) -> None:
        if len(self.lines) >= MAX_LINES:
            self.dropped += 1
            return
        self.lines.append({"level": level, "text": text})

    def take(self) -> list[dict[str, str]]:
        out = self.lines
        if self.dropped:
            out = out + [{"level": "warn", "text": f"… {self.dropped} linha(s) omitida(s)"}]
        self.lines = []
        self.dropped = 0
        return out


class _Stream:
    """Arquivo falso para o stdout/stderr: cada linha completa vira uma linha do console."""

    def __init__(self, level: str, sink: _Sink) -> None:
        self.level = level
        self.sink = sink
        self.buffer = ""

    def write(self, text: str) -> int:
        self.buffer += text
        while "\n" in self.buffer:
            line, self.buffer = self.buffer.split("\n", 1)
            self.sink.add(self.level, line)
        return len(text)

    def flush(self) -> None:
        pass

    def close_line(self) -> None:
        if self.buffer:
            self.sink.add(self.level, self.buffer)
            self.buffer = ""


class _Capture:
    def __enter__(self) -> "_Capture":
        self.sink = _Sink()
        self.out = _Stream("log", self.sink)
        self.err = _Stream("error", self.sink)
        self.saved = (sys.stdout, sys.stderr)
        sys.stdout, sys.stderr = self.out, self.err
        return self

    def __exit__(self, *exc: object) -> bool:
        self.out.close_line()
        self.err.close_line()
        sys.stdout, sys.stderr = self.saved
        return False


def _error(e: BaseException) -> dict[str, Any]:
    message = f"{type(e).__name__}: {e}"
    line = None
    if isinstance(e, SyntaxError) and e.filename == FILENAME:
        message = f"SyntaxError: {e.msg}"
        line = e.lineno
    # A linha é a do último frame no código do usuário.
    for frame in traceback.extract_tb(e.__traceback__):
        if frame.filename == FILENAME:
            line = frame.lineno
    return {"message": message, "line": line} if line else {"message": message}


def _serializable(value: Any) -> Any:
    try:
        json.dumps(value)
        return value
    except (TypeError, ValueError):
        return f"[valor não serializável: {value!r}]"


def load(code: str, name: str, io_json: str = "null") -> str:
    """Executa o código num namespace novo e guarda a função pedida e a conversão de entrada e saída."""
    global _fn, _io, _helpers
    _fn = None
    _io = json.loads(io_json)
    # Classes e conversores novos a cada load: um ListNode.__lt__ = ... não vaza para a próxima execução.
    _helpers = {"__name__": "helpers"}
    exec(_HELPERS_CODE, _helpers)
    # ListNode e TreeNode ficam disponíveis sem import, como no enunciado.
    namespace: dict[str, Any] = {"__name__": "solution", **_helpers["HELPERS"]}
    error = None
    with _Capture() as capture:
        try:
            exec(compile(code, FILENAME, "exec"), namespace)
            fn = namespace.get(name)
            if callable(fn):
                _fn = fn
            else:
                error = {"message": f"A função {name} não foi encontrada"}
        except BaseException as e:
            error = _error(e)
    return json.dumps({"ok": error is None, "error": error, "logs": capture.sink.take()})


def run_case(input_json: str) -> str:
    """Chama a função guardada com os argumentos do caso."""
    with _Capture() as capture:
        start = time.perf_counter()
        try:
            # Com io, os arrays viram ListNode/TreeNode novos a cada caso, e o retorno volta a array.
            args = _helpers["decode_args"](json.loads(input_json), _io)
            got = _helpers["encode_result"](_fn(*args), _io)
            outcome: dict[str, Any] = {"got": _serializable(got)}
        except BaseException as e:
            outcome = {"error": _error(e)}
        elapsed = (time.perf_counter() - start) * 1000
    outcome["logs"] = capture.sink.take()
    outcome["timeMs"] = elapsed
    return json.dumps(outcome)
`;
