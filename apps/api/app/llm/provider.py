"""A interface (port) que o tutor usa para falar com um LLM.

`LLMProvider` é um `typing.Protocol`: *structural typing*. Uma classe não precisa herdar dele; basta
ter os mesmos métodos com as mesmas assinaturas para o type checker aceitar. O `AnthropicProvider`
e o `FakeProvider` são dois adapters dessa mesma port.

A interface é mínima de propósito (ADR 0004 e 0010): sem tool use, sem visão, sem vários
provedores. Cresce quando houver necessidade.
"""

from collections.abc import Iterator, Sequence
from typing import Protocol

from app.llm.types import Completion, Message, Model, StreamEvent, SystemBlock


class LLMError(Exception):
    """Falha ao falar com o provedor (rede, chave inválida, rate limit da Anthropic, 5xx...).

    O adapter captura as exceções do SDK e relança como `LLMError`, para o tutor não depender do
    SDK. Na #16, o módulo `modules/tutor` traduz para um `DomainError` (de `app/errors.py`) com
    o status HTTP certo.
    """


class LLMProvider(Protocol):
    """O que o tutor precisa de um LLM: uma resposta inteira ou em streaming."""

    def chat(
        self,
        messages: Sequence[Message],
        system: Sequence[SystemBlock],
        model: Model,
        max_tokens: int,
    ) -> Completion:
        """Manda a conversa e espera a resposta completa.

        `messages` é o histórico inteiro (a API não guarda estado), `system` são os blocos do system
        prompt, na ordem, e `max_tokens` é o teto da resposta. Levanta `LLMError` se o provedor
        falhar.
        """
        ...

    def stream(
        self,
        messages: Sequence[Message],
        system: Sequence[SystemBlock],
        model: Model,
        max_tokens: int,
    ) -> Iterator[StreamEvent]:
        """Igual ao `chat`, mas produz a resposta aos poucos.

        Produz vários `TextDelta` e termina com exatamente um `StreamEnd` (com o uso de tokens).
        Quem consome repassa cada delta ao navegador por SSE, o que dá uma TTFT (*time to first
        token*) baixa. Levanta `LLMError` se o provedor falhar, inclusive no meio do stream.
        """
        ...
