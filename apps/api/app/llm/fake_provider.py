"""`FakeProvider`: o LLM dos testes. Implementado pelo agente na #14, a pedido do Henrique.

É um *fake* (um tipo de *test double*): uma implementação de verdade, só que simples e
previsível. Ele devolve respostas roteirizadas e grava cada chamada, para o teste conferir o que o
tutor mandou (o modelo, o system, as mensagens). Nenhum teste chama a rede nem gasta tokens.

Os comentários "O que era para fazer" / "O que foi feito" marcam os pontos que eram do Henrique.
"""

from collections.abc import Iterator, Sequence
from dataclasses import dataclass

from app.llm.provider import LLMError
from app.llm.types import (
    Completion,
    Message,
    Model,
    StreamEnd,
    StreamEvent,
    SystemBlock,
    TextDelta,
    Usage,
)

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

    def _record(
        self,
        messages: Sequence[Message],
        system: Sequence[SystemBlock],
        model: Model,
        max_tokens: int,
        streamed: bool,
    ) -> None:
        # O que era para fazer: guardar o que o tutor mandou, para o teste conferir depois.
        # O que foi feito: `list(...)` cria uma CÓPIA. Se gravássemos a própria lista recebida, e
        # quem chamou desse `append` nela depois, a gravação mudaria junto (é o mesmo objeto na
        # memória). O `test_chat_records_the_call` testa exatamente isso.
        self.calls.append(RecordedCall(list(messages), list(system), model, max_tokens, streamed))

    def _next_reply(self) -> str:
        # O que era para fazer: entregar as respostas em ordem e falhar quando acabarem.
        # O que foi feito: `pop(0)` tira e devolve o primeiro item da lista (uma fila FIFO). Lista
        # vazia vira `LLMError`, o mesmo erro que o adapter real levanta quando a Anthropic falha:
        # assim os testes do tutor simulam "provedor fora do ar" sem rede.
        if not self.replies:
            raise LLMError("FakeProvider sem respostas roteirizadas.")
        return self.replies.pop(0)

    def chat(
        self,
        messages: Sequence[Message],
        system: Sequence[SystemBlock],
        model: Model,
        max_tokens: int,
    ) -> Completion:
        # O que era para fazer: gravar a chamada e devolver a próxima resposta inteira.
        # O que foi feito: grava com `streamed=False` e embrulha o texto num `Completion`, com o
        # uso e o stop_reason fixos do fake.
        self._record(messages, system, model, max_tokens, streamed=False)
        text = self._next_reply()
        return Completion(text, self.usage, FAKE_STOP_REASON)

    def stream(
        self,
        messages: Sequence[Message],
        system: Sequence[SystemBlock],
        model: Model,
        max_tokens: int,
    ) -> Iterator[StreamEvent]:
        # O que era para fazer: imitar o streaming, com a resposta em pedaços e o uso no fim.
        # O que foi feito: como a função tem `yield`, ela é um GERADOR. Chamar `fake.stream(...)`
        # não executa nada: o corpo só roda quando alguém itera (`for`, `list(...)`). Por isso o
        # `LLMError` de "sem respostas" só aparece na primeira iteração, igual ao SDK de verdade.
        self._record(messages, system, model, max_tokens, streamed=True)
        text = self._next_reply()
        # `range(0, len, passo)` dá 0, 4, 8...; o fatiamento `text[8:12]` num texto de 10
        # caracteres devolve só "ij", então o último pedaço sai menor sem tratamento especial.
        for start in range(0, len(text), self.chunk_size):
            yield TextDelta(text[start : start + self.chunk_size])
        yield StreamEnd(self.usage, FAKE_STOP_REASON)
