"""Adapter da Claude API (SDK oficial `anthropic`). Implementado pelo agente na #14, a pedido do
Henrique.

O trabalho fica em duas partes:

1. `to_anthropic_params`: uma função **pura** que traduz os nossos tipos para o dicionário que
   o SDK recebe. Por ser pura, dá para testar sem rede e sem o SDK
   (`tests/test_llm_anthropic_params.py`).
2. `AnthropicProvider`: chama o SDK com esses parâmetros e traduz a resposta de volta
   (`Completion`, `TextDelta`, `StreamEnd`, `Usage`), e as exceções do SDK para `LLMError`.

Os comentários "O que era para fazer" / "O que foi feito" marcam os pontos que eram do Henrique.
"""

from collections.abc import Iterator, Sequence
from typing import Literal, NotRequired, TypedDict

import anthropic
from anthropic.types import TextBlock
from anthropic.types import Usage as AnthropicUsage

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

DEFAULT_STOP_REASON = "end_turn"
"""O SDK tipa o `stop_reason` como opcional; numa resposta terminada ele sempre vem preenchido."""

STREAM_PARSE_ERRORS: tuple[type[Exception], ...] = (AssertionError, RuntimeError, TypeError)
"""Exceções que o `MessageStream` do SDK levanta quando o SSE vem incompleto ou fora de ordem."""

ANTHROPIC_MODELS: dict[Model, str] = {
    Model.HINT: "claude-haiku-5-5",
    Model.REVIEW: "claude-sonnet-5-5",
}
"""A tarefa (`Model`) vira o modelo da Claude API (ADR 0012): Haiku nas dicas, Sonnet na revisão."""


class CacheControlParam(TypedDict):
    type: Literal["ephemeral"]


class TextBlockParam(TypedDict):
    """Um bloco de texto do `system`, no formato da API."""

    type: Literal["text"]
    text: str
    cache_control: NotRequired[CacheControlParam]


class MessageParam(TypedDict):
    role: Literal["user", "assistant"]
    content: str


class AnthropicParams(TypedDict):
    """Os argumentos de `client.messages.create(**params)` e `client.messages.stream(**params)`."""

    model: str
    max_tokens: int
    system: list[TextBlockParam]
    messages: list[MessageParam]


def to_anthropic_params(
    messages: Sequence[Message],
    system: Sequence[SystemBlock],
    model: Model,
    max_tokens: int,
) -> AnthropicParams:
    """Traduz uma chamada do `LLMProvider` para os parâmetros da Claude API.

    Regras:
    - `model` vira a string do modelo pelo `ANTHROPIC_MODELS` (`Model.HINT` → `"claude-haiku-5-5"`).
    - Cada `SystemBlock` vira `{"type": "text", "text": ...}`, na mesma ordem. Só os blocos com
      `cache=True` ganham `"cache_control": {"type": "ephemeral"}`: esse é o *breakpoint* do prompt
      caching. A API permite até 4 por chamada.
    - Cada `Message` vira `{"role": ..., "content": ...}`, na mesma ordem.
    """
    # O que era para fazer: traduzir os NOSSOS tipos (dataclasses) para os dicionários do SDK.
    # O que foi feito: um laço nos blocos do system. Cada um começa sem `cache_control`, e a chave
    # só entra quando `block.cache` é True: a API cacheia todo o prefixo até o bloco marcado.
    system_params: list[TextBlockParam] = []
    for block in system:
        param: TextBlockParam = {"type": "text", "text": block.text}
        if block.cache:
            param["cache_control"] = {"type": "ephemeral"}
        system_params.append(param)

    # As mensagens são uma tradução 1 para 1, então uma list comprehension basta.
    message_params: list[MessageParam] = [
        {"role": message.role, "content": message.content} for message in messages
    ]

    # `Model` diz a tarefa ("hint"); o dicionário traduz para o modelo da API ("claude-haiku-5-5").
    return {
        "model": ANTHROPIC_MODELS[model],
        "max_tokens": max_tokens,
        "system": system_params,
        "messages": message_params,
    }


def _to_usage(usage: AnthropicUsage) -> Usage:
    """Traduz o `usage` do SDK para o nosso `Usage`."""
    # O que era para fazer: converter os nomes do SDK para os nossos e tratar os campos opcionais.
    # O que foi feito: `cache_read_input_tokens` e `cache_creation_input_tokens` são
    # `Optional[int]` no SDK (vêm `None` quando não houve cache). `x or 0` troca `None` por 0.
    return Usage(
        input_tokens=usage.input_tokens,
        output_tokens=usage.output_tokens,
        cache_read_tokens=usage.cache_read_input_tokens or 0,
        cache_write_tokens=usage.cache_creation_input_tokens or 0,
    )


class AnthropicProvider:
    """`LLMProvider` de verdade, falando com a Claude API.

    Passo a passo sugerido para a #14:
    - `__init__`: crie e guarde um `anthropic.Anthropic(api_key=api_key)`. A chave vem do `Settings`
      (`ANTHROPIC_API_KEY`), nunca de `os.environ` direto, e só existe na API.
    - `chat`: `client.messages.create(**to_anthropic_params(...))`. O texto está em
      `response.content` (uma lista de blocos: junte os do tipo `text`), o motivo da parada em
      `response.stop_reason` e o uso em `response.usage`.
    - `stream`: `with client.messages.stream(**params) as s:` e, para cada pedaço de
      `s.text_stream`, `yield TextDelta(pedaço)`. No fim, `s.get_final_message()` traz o
      `usage` e o `stop_reason` para o `StreamEnd`.
    - Uso: `usage.input_tokens`, `usage.output_tokens`, `usage.cache_read_input_tokens` e
      `usage.cache_creation_input_tokens`. Os dois do cache podem vir `None`, e aí valem 0.
    - Erros: capture `anthropic.APIError` (a base dos erros do SDK) e relance como `LLMError`,
      com `raise LLMError(...) from exc` para não perder o erro original.
    """

    def __init__(self, api_key: str) -> None:
        # O que era para fazer: criar o client do SDK com a chave que veio do Settings.
        # O que foi feito: o client é criado uma vez e guardado; ele mantém um pool de conexões
        # HTTP, que é reaproveitado entre as chamadas. O `_` indica atributo interno da classe.
        self._client = anthropic.Anthropic(api_key=api_key)

    def chat(
        self,
        messages: Sequence[Message],
        system: Sequence[SystemBlock],
        model: Model,
        max_tokens: int,
    ) -> Completion:
        # O que era para fazer: chamar a API sem streaming e traduzir a resposta.
        # O que foi feito: `**params` "espalha" o dicionário como argumentos nomeados
        # (`create(model=..., max_tokens=..., ...)`). A resposta traz `content`, uma lista de
        # blocos que pode ter outros tipos além de texto (tool use, por exemplo); o `isinstance`
        # fica só com os de texto, e o `"".join` junta todos numa string.
        params = to_anthropic_params(messages, system, model, max_tokens)
        try:
            response = self._client.messages.create(**params)
        except anthropic.AnthropicError as exc:
            # `AnthropicError` é a base de TODOS os erros do SDK; o `APIError` é só uma parte.
            # `from exc` encadeia o erro original: no traceback aparece a causa (401, 429, rede...).
            raise LLMError(f"Falha ao chamar a Claude API: {exc}") from exc

        text = "".join(block.text for block in response.content if isinstance(block, TextBlock))
        return Completion(
            text=text,
            usage=_to_usage(response.usage),
            stop_reason=response.stop_reason or DEFAULT_STOP_REASON,
        )

    def stream(
        self,
        messages: Sequence[Message],
        system: Sequence[SystemBlock],
        model: Model,
        max_tokens: int,
    ) -> Iterator[StreamEvent]:
        # O que era para fazer: a mesma chamada, mas entregando o texto aos poucos.
        # O que foi feito: um gerador (tem `yield`). O `with` abre a conexão SSE com a Anthropic e
        # a fecha no fim, mesmo se quem consome parar no meio. `text_stream` produz só os pedaços
        # de texto, e `get_final_message()` devolve a mensagem completa, com o `usage` (que só
        # existe quando a resposta termina).
        #
        # O `try` envolve o `with` INTEIRO, e não só a abertura: a conexão pode cair no meio da
        # resposta, e o erro sai então durante o `for`.
        #
        # Além do `AnthropicError`, o `MessageStream` do SDK levanta exceções comuns quando o SSE
        # chega estragado: `AssertionError` se o corpo acaba antes do `message_start` (no
        # `get_final_message`), `RuntimeError` com eventos fora de ordem e `TypeError` com um tipo
        # de evento desconhecido. Todas viram `LLMError`, como promete o `LLMProvider.stream`.
        params = to_anthropic_params(messages, system, model, max_tokens)
        try:
            with self._client.messages.stream(**params) as stream:
                for chunk in stream.text_stream:
                    yield TextDelta(chunk)
                final = stream.get_final_message()
        except (anthropic.AnthropicError, *STREAM_PARSE_ERRORS) as exc:
            raise LLMError(f"Falha no streaming da Claude API: {exc}") from exc

        yield StreamEnd(
            usage=_to_usage(final.usage),
            stop_reason=final.stop_reason or DEFAULT_STOP_REASON,
        )
