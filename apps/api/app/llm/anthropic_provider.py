"""Adapter da Claude API (SDK oficial `anthropic`). Implementado pelo Henrique na #14.

Este arquivo ainda **não importa** o `anthropic`: o `uv add anthropic` faz parte da #14.

O trabalho fica em duas partes:

1. `to_anthropic_params`: uma função **pura** que traduz os nossos tipos para o dicionário que
   o SDK recebe. Por ser pura, dá para testar sem rede e sem o SDK (`tests/test_llm_anthropic_params.py`).
2. `AnthropicProvider`: chama o SDK com esses parâmetros e traduz a resposta de volta
   (`Completion`, `TextDelta`, `StreamEnd`, `Usage`), e as exceções do SDK para `LLMError`.
"""

from collections.abc import Iterator, Sequence
from typing import Literal, NotRequired, TypedDict

from app.llm.types import Completion, Message, Model, StreamEvent, SystemBlock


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
    """Os argumentos de `client.messages.create(**params)` e de `client.messages.stream(**params)`."""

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
    - `model` vira a string do modelo (`Model.HINT` → `"claude-haiku-5-5"`).
    - Cada `SystemBlock` vira `{"type": "text", "text": ...}`, na mesma ordem. Só os blocos com
      `cache=True` ganham `"cache_control": {"type": "ephemeral"}`: esse é o *breakpoint* do prompt
      caching. A API permite até 4 por chamada.
    - Cada `Message` vira `{"role": ..., "content": ...}`, na mesma ordem.
    """
    raise NotImplementedError("Henrique implementa na #14")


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
        raise NotImplementedError("Henrique implementa na #14")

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
