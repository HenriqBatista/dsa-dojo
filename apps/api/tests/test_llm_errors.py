"""Tutor sem a chave e falhas do SDK no meio do stream. Sem rede: o client do SDK é falso."""

from collections.abc import Iterator
from types import SimpleNamespace, TracebackType

import anthropic
import pytest
from pydantic import SecretStr

from app.config import Settings
from app.errors import DomainError
from app.llm.anthropic_provider import AnthropicProvider
from app.llm.dependencies import TUTOR_NOT_CONFIGURED, get_llm_provider
from app.llm.gemini_provider import GeminiProvider
from app.llm.provider import LLMError
from app.llm.types import Message, Model, TextDelta

MESSAGES = [Message("user", "oi")]


# --- Provedor e chave da API ----------------------------------------------------------------
# O `Settings` também lê o `.env`, então os testes passam o provedor e as chaves explicitamente.


@pytest.mark.parametrize("key", [None, SecretStr(""), SecretStr("   ")])
def test_missing_key_raises_tutor_not_configured(key: SecretStr | None) -> None:
    settings = Settings(llm_provider="anthropic", anthropic_api_key=key)

    with pytest.raises(DomainError) as info:
        get_llm_provider(settings)

    assert info.value.code == TUTOR_NOT_CONFIGURED
    assert info.value.status == 503


def test_key_builds_the_anthropic_provider() -> None:
    settings = Settings(llm_provider="anthropic", anthropic_api_key=SecretStr("sk-ant-teste"))

    assert isinstance(get_llm_provider(settings), AnthropicProvider)


def test_anthropic_is_the_default_provider() -> None:
    assert Settings.model_fields["llm_provider"].default == "anthropic"


@pytest.mark.parametrize("key", [None, SecretStr(""), SecretStr("   ")])
def test_gemini_without_its_key_raises_tutor_not_configured(key: SecretStr | None) -> None:
    # A chave da Anthropic não serve: só a do provedor escolhido conta.
    settings = Settings(
        llm_provider="gemini", gemini_api_key=key, anthropic_api_key=SecretStr("sk-ant-teste")
    )

    with pytest.raises(DomainError) as info:
        get_llm_provider(settings)

    assert info.value.code == TUTOR_NOT_CONFIGURED
    assert "GEMINI_API_KEY" in info.value.message


def test_gemini_key_builds_the_gemini_provider() -> None:
    settings = Settings(
        llm_provider="gemini",
        gemini_api_key=SecretStr("gemini-teste"),
        gemini_hint_model="modelo-dica",
        gemini_review_model="modelo-revisao",
    )

    provider = get_llm_provider(settings)

    assert isinstance(provider, GeminiProvider)
    assert provider._models == {Model.HINT: "modelo-dica", Model.REVIEW: "modelo-revisao"}


def test_keys_are_hidden_in_repr() -> None:
    settings = Settings(
        anthropic_api_key=SecretStr("sk-ant-segredo"), gemini_api_key=SecretStr("gemini-segredo")
    )

    assert "sk-ant-segredo" not in repr(settings)
    assert "gemini-segredo" not in repr(settings)


# --- Falhas no stream -----------------------------------------------------------------------


class FakeStream:
    """Imita o `MessageStream` do SDK: entrega `chunks` e depois levanta `error`."""

    def __init__(self, chunks: list[str], error: Exception) -> None:
        self.chunks = chunks
        self.error = error

    def __enter__(self) -> "FakeStream":
        return self

    def __exit__(
        self,
        exc_type: type[BaseException] | None,
        exc: BaseException | None,
        tb: TracebackType | None,
    ) -> None:
        return None

    @property
    def text_stream(self) -> Iterator[str]:
        yield from self.chunks
        raise self.error

    def get_final_message(self) -> None:
        raise AssertionError("não deveria chegar aqui")


def provider_with_stream(stream: FakeStream) -> AnthropicProvider:
    provider = AnthropicProvider("sk-ant-teste")
    # Troca o client do SDK por um objeto com `messages.stream(...)` que devolve o fake.
    provider._client = SimpleNamespace(  # type: ignore[assignment]
        messages=SimpleNamespace(stream=lambda **_: stream)
    )
    return provider


@pytest.mark.parametrize(
    "error",
    [
        AssertionError(),  # corpo acabou antes do `message_start`
        RuntimeError("evento fora de ordem"),
        TypeError("tipo de evento desconhecido"),
        anthropic.AnthropicError("erro genérico do SDK"),
    ],
)
def test_stream_errors_become_llm_error(error: Exception) -> None:
    provider = provider_with_stream(FakeStream(["Pense ", "no "], error))
    events = provider.stream(MESSAGES, [], Model.HINT, 100)

    # Os deltas que chegaram antes da falha saem normalmente; o erro vem depois, como `LLMError`.
    assert next(events) == TextDelta("Pense ")
    assert next(events) == TextDelta("no ")
    with pytest.raises(LLMError) as info:
        next(events)
    assert info.value.__cause__ is error
