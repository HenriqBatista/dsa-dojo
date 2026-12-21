"""`TutorService` sobre o `FakeProvider` (#15): modelo, limites e repasse do stream."""

import pytest

from app.db.models import Lang
from app.llm.fake_provider import FakeProvider
from app.llm.provider import LLMError
from app.llm.types import Message, Model, StreamEnd, TextDelta
from app.tutor.context import TutorContext
from app.tutor.prompts import REVIEW_SYSTEM_PROMPT, SOCRATIC_SYSTEM_PROMPT
from app.tutor.service import HINT_MAX_TOKENS, REVIEW_MAX_TOKENS, TutorService

CTX = TutorContext(
    problem_slug="two-sum",
    title="Soma de Dois",
    statement="Dado um array de inteiros e um alvo...",
    opened_steps=[],
    lang=Lang.PY,
    code="def two_sum(nums, target):\n    pass",
)
HISTORY = [Message("user", "Por onde começo?"), Message("assistant", "O que o problema pede?")]


def test_hint_uses_hint_model_and_socratic_prompt() -> None:
    fake = FakeProvider(["Que estrutura guarda o que você já viu?"])

    completion = TutorService(fake).hint(CTX, HISTORY, "Uso dois loops?")

    assert completion.text == "Que estrutura guarda o que você já viu?"
    (call,) = fake.calls
    assert call.model is Model.HINT
    assert call.max_tokens == HINT_MAX_TOKENS
    assert call.system[0].text == SOCRATIC_SYSTEM_PROMPT
    assert call.messages[:2] == HISTORY
    assert "Uso dois loops?" in call.messages[-1].content


def test_stream_hint_passes_events_through() -> None:
    fake = FakeProvider(["Pense num hash map."], chunk_size=5)

    events = list(TutorService(fake).stream_hint(CTX, HISTORY, "E agora?"))

    assert all(isinstance(event, TextDelta) for event in events[:-1])
    assert isinstance(events[-1], StreamEnd)
    text = "".join(event.text for event in events if isinstance(event, TextDelta))
    assert text == "Pense num hash map."
    assert fake.calls[0].streamed is True
    assert fake.calls[0].model is Model.HINT


def test_review_uses_review_model_and_prompt() -> None:
    fake = FakeProvider(["Correto, O(n) de tempo e espaço."])

    TutorService(fake).review(CTX)

    (call,) = fake.calls
    assert call.model is Model.REVIEW
    assert call.max_tokens == REVIEW_MAX_TOKENS
    assert call.system[0].text == REVIEW_SYSTEM_PROMPT
    (message,) = call.messages
    assert message.role == "user"
    assert CTX.code in message.content


def test_provider_error_propagates() -> None:
    with pytest.raises(LLMError):
        TutorService(FakeProvider([])).hint(CTX, HISTORY, "Oi?")


def test_stream_hint_error_surfaces_only_when_iterating() -> None:
    """`stream_hint` é um gerador: chamar não faz nada, o erro aparece na primeira iteração."""
    fake = FakeProvider([])
    events = TutorService(fake).stream_hint(CTX, HISTORY, "Oi?")

    assert fake.calls == []
    with pytest.raises(LLMError):
        next(events)
