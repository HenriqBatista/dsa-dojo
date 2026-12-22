"""Tipos que circulam entre o tutor e qualquer provedor de LLM.

Estes tipos são **nossos**, não de nenhum SDK. O tutor só conhece eles, e cada adapter
(`anthropic_provider.py`, `gemini_provider.py`, `fake_provider.py`) traduz para o formato do seu
provedor. Assim trocar
de provedor não mexe no tutor (ports & adapters, ver `docs/guias/llm-e-tutor.md`).

Este arquivo já está pronto: só tem dados, sem lógica para implementar.
"""

from dataclasses import dataclass
from enum import StrEnum
from typing import Literal

Role = Literal["user", "assistant"]
"""Quem falou. O `system` não é um role de mensagem: na Claude API ele vai num campo separado
(`system`), e no Gemini também (`system_instruction`). O Gemini chama o `assistant` de `model`."""


@dataclass(frozen=True)
class Message:
    """Um turno da conversa.

    A API é *stateless*: a cada chamada mandamos o histórico inteiro, em ordem, alternando
    `user` e `assistant` e terminando com `user` (a pergunta que o modelo vai responder).
    """

    role: Role
    content: str


@dataclass(frozen=True)
class SystemBlock:
    """Um pedaço do system prompt.

    O system é uma lista de blocos, e não uma string, por causa do **prompt caching**: com
    `cache=True` o adapter marca um *breakpoint* (`cache_control`) no fim do bloco, e a API guarda
    todo o prefixo até ali. Na próxima chamada, se o prefixo for idêntico byte a byte, é cache hit.

    O Gemini não tem breakpoint: ele cacheia prefixos repetidos sozinho (*cache implícito*), e o
    adapter dele ignora o `cache`.
    """

    text: str
    cache: bool = False


class Model(StrEnum):
    """A tarefa, e não o nome do modelo (*model routing*, ADRs 0004 e 0012).

    Cada adapter traduz a tarefa para um modelo do seu provedor: na Anthropic, `ANTHROPIC_MODELS`
    (`HINT` → Haiku, `REVIEW` → Sonnet); no Gemini, os nomes vêm do `Settings`. Assim o tutor
    escolhe "dica" ou "revisão" sem saber qual provedor está atrás.
    """

    HINT = "hint"
    """Dicas: barato e rápido, a latência importa mais que a profundidade."""
    REVIEW = "review"
    """Revisão da solução: mais forte, roda poucas vezes."""


@dataclass(frozen=True)
class Usage:
    """Tokens gastos numa chamada. Alimenta o limite de uso e a observabilidade.

    - `input_tokens`: entrada que **não** veio do cache (preço cheio).
    - `cache_write_tokens`: entrada gravada no cache nesta chamada (1,25× o preço da entrada).
    - `cache_read_tokens`: entrada lida do cache (0,1× no Haiku 5.5).
    - `output_tokens`: a resposta gerada (o token mais caro). No Gemini, inclui os tokens de
      raciocínio (*thinking*), que também são cobrados como saída.

    A entrada total é a soma das três primeiras. Os preços acima são os da Anthropic; o Gemini só
    informa a leitura do cache (`cache_write_tokens` fica 0).
    """

    input_tokens: int
    output_tokens: int
    cache_read_tokens: int = 0
    cache_write_tokens: int = 0


@dataclass(frozen=True)
class Completion:
    """A resposta completa de uma chamada sem streaming.

    `stop_reason` diz por que o modelo parou: `end_turn` (terminou), `max_tokens` (bateu no limite e
    a resposta está cortada) e outros.
    """

    text: str
    usage: Usage
    stop_reason: str


@dataclass(frozen=True)
class TextDelta:
    """Evento de streaming: mais um pedaço de texto da resposta."""

    text: str


@dataclass(frozen=True)
class StreamEnd:
    """Último evento do streaming: o uso só é conhecido quando a resposta termina."""

    usage: Usage
    stop_reason: str


StreamEvent = TextDelta | StreamEnd
"""O que `LLMProvider.stream` produz: vários `TextDelta` e, por último, um `StreamEnd`."""
