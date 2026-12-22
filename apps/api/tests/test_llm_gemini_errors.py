"""`GeminiProvider` com um client falso: respostas, stream e falhas do SDK (#50). Sem rede."""

from collections.abc import Iterator
from types import SimpleNamespace

import httpx
import pytest
from google.genai import errors, types

from app.llm.gemini_provider import GeminiProvider
from app.llm.provider import LLMError
from app.llm.types import Completion, Message, Model, StreamEnd, TextDelta, Usage

MESSAGES = [Message("user", "oi")]


def _chunk(
    text: str | None,
    reason: types.FinishReason | None = None,
    usage: types.GenerateContentResponseUsageMetadata | None = None,
) -> types.GenerateContentResponse:
    """Uma resposta (ou um pedaço do stream) no formato do SDK."""
    parts = [types.Part(text=text)] if text is not None else []
    candidate = types.Candidate(
        content=types.Content(role="model", parts=parts), finish_reason=reason
    )
    return types.GenerateContentResponse(candidates=[candidate], usage_metadata=usage)


USAGE = types.GenerateContentResponseUsageMetadata(
    prompt_token_count=120, cached_content_token_count=100, candidates_token_count=7
)


def provider_with(**models: object) -> GeminiProvider:
    """Troca o client do SDK por um objeto com `models.generate_content(...)` e/ou `..._stream`."""
    provider = GeminiProvider("gemini-teste", hint_model="flash", review_model="pro")
    provider._client = SimpleNamespace(models=SimpleNamespace(**models))  # type: ignore[assignment]
    return provider


# --- Chat ------------------------------------------------------------------------------------


def test_chat_translates_the_response() -> None:
    response = _chunk("Pense no complemento.", types.FinishReason.STOP, USAGE)
    provider = provider_with(generate_content=lambda **_: response)

    assert provider.chat(MESSAGES, [], Model.HINT, 100) == Completion(
        text="Pense no complemento.",
        usage=Usage(input_tokens=20, output_tokens=7, cache_read_tokens=100),
        stop_reason="end_turn",
    )


def test_chat_without_text_returns_an_empty_string() -> None:
    response = _chunk(None, types.FinishReason.SAFETY)
    provider = provider_with(generate_content=lambda **_: response)

    completion = provider.chat(MESSAGES, [], Model.HINT, 100)

    assert (completion.text, completion.stop_reason) == ("", "safety")


@pytest.mark.parametrize(
    "error",
    [
        errors.ClientError(429, {"error": {"message": "limite", "status": "RESOURCE_EXHAUSTED"}}),
        errors.ServerError(503, {"error": {"message": "fora do ar", "status": "UNAVAILABLE"}}),
        httpx.ConnectError("conexão recusada"),
    ],
)
def test_chat_errors_become_llm_error(error: Exception) -> None:
    def fail(**_: object) -> None:
        raise error

    provider = provider_with(generate_content=fail)

    with pytest.raises(LLMError) as info:
        provider.chat(MESSAGES, [], Model.HINT, 100)
    assert info.value.__cause__ is error


# --- Stream ----------------------------------------------------------------------------------


def test_stream_yields_deltas_and_ends_with_the_usage() -> None:
    chunks = [_chunk("Pense "), _chunk(""), _chunk("no alvo.", types.FinishReason.STOP, USAGE)]
    provider = provider_with(generate_content_stream=lambda **_: iter(chunks))

    events = list(provider.stream(MESSAGES, [], Model.HINT, 100))

    # O pedaço vazio não vira delta, e há exatamente um `StreamEnd`, no fim.
    assert events == [
        TextDelta("Pense "),
        TextDelta("no alvo."),
        StreamEnd(
            usage=Usage(input_tokens=20, output_tokens=7, cache_read_tokens=100),
            stop_reason="end_turn",
        ),
    ]


def test_stream_cut_by_max_tokens_says_so() -> None:
    chunks = [_chunk("Pense", types.FinishReason.MAX_TOKENS, USAGE)]
    provider = provider_with(generate_content_stream=lambda **_: iter(chunks))

    end = list(provider.stream(MESSAGES, [], Model.HINT, 100))[-1]

    assert isinstance(end, StreamEnd)
    assert end.stop_reason == "max_tokens"


@pytest.mark.parametrize(
    "error",
    [
        errors.ServerError(500, {"error": {"message": "erro interno", "status": "INTERNAL"}}),
        errors.UnknownApiResponseError("resposta estranha"),
        httpx.ReadTimeout("a conexão caiu"),
    ],
)
def test_stream_errors_become_llm_error(error: Exception) -> None:
    def broken_stream(**_: object) -> Iterator[types.GenerateContentResponse]:
        yield _chunk("Pense ")
        yield _chunk("no ")
        raise error

    provider = provider_with(generate_content_stream=broken_stream)
    events = provider.stream(MESSAGES, [], Model.HINT, 100)

    # Os deltas que chegaram antes da falha saem normalmente; o erro vem depois, como `LLMError`.
    assert next(events) == TextDelta("Pense ")
    assert next(events) == TextDelta("no ")
    with pytest.raises(LLMError) as info:
        next(events)
    assert info.value.__cause__ is error
