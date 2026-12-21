"""`FakeProvider`: o LLM dos testes. Implementado pelo Henrique na #14.

É um *fake* (um tipo de *test double*): uma implementação de verdade, só que simples e
previsível. Ele devolve respostas roteirizadas e grava cada chamada, para o teste conferir o que o
tutor mandou (o modelo, o system, as mensagens). Nenhum teste chama a rede nem gasta tokens.

O `__init__` já vem pronto, para os testes conseguirem criar o fake antes de `chat` e `stream`
existirem.
"""

from collections.abc import Iterator, Sequence
from dataclasses import dataclass

from app.llm.types import Completion, Message, Model, StreamEvent, SystemBlock, Usage

FAKE_USAGE = Usage(input_tokens=100, output_tokens=20)
"""O uso que o fake informa em toda resposta, a menos que outro seja passado."""

FAKE_STOP_REASON = "end_turn"


@dataclass(frozen=True)
class RecordedCall:
    """Uma chamada recebida pelo fake, com tudo o que o tutor mandou."""

    messages: list[Message]
    system: list[SystemBlock]
    model: Model
    max_tokens: int
    streamed: bool


class FakeProvider:
    """Responde, em ordem, com as strings de `replies`.

    - `chat`: grava a chamada em `calls` (com `streamed=False`) e devolve a próxima resposta como
      `Completion(text, usage, FAKE_STOP_REASON)`.
    - `stream`: grava a chamada (com `streamed=True`), quebra a próxima resposta em pedaços de
      `chunk_size` caracteres (`"abcdefghij"` com 4 → `"abcd"`, `"efgh"`, `"ij"`), produz um
      `TextDelta` por pedaço e termina com `StreamEnd(usage, FAKE_STOP_REASON)`.
    - Sem respostas sobrando, levanta `LLMError` (é assim que os testes simulam o provedor fora
      do ar). No `stream`, o erro sai na primeira iteração, como num gerador de verdade.
    - Grave as listas como cópias (`list(messages)`), para o teste ver o que foi mandado mesmo
      que quem chamou altere a lista depois.
    """

    def __init__(
        self, replies: Sequence[str], chunk_size: int = 4, usage: Usage = FAKE_USAGE
    ) -> None:
        self.replies = list(replies)
        self.chunk_size = chunk_size
        self.usage = usage
        self.calls: list[RecordedCall] = []

    def chat(
        self,
        messages: Sequence[Message],
        system: Sequence[SystemBlock],
        model: Model,
        max_tokens: int,
    ) -> Completion:
        raise NotImplementedError("Henrique implementa na #14")

    def stream(
        self,
        messages: Sequence[Message],
        system: Sequence[SystemBlock],
        model: Model,
        max_tokens: int,
    ) -> Iterator[StreamEvent]:
        raise NotImplementedError("Henrique implementa na #14")
