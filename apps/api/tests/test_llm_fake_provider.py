"""Comportamento do `FakeProvider`, o LLM dos testes (#14)."""

import pytest

from app.llm.fake_provider import FAKE_STOP_REASON, FAKE_USAGE, FakeProvider
from app.llm.provider import LLMError
from app.llm.types import Message, Model, StreamEnd, SystemBlock, TextDelta, Usage

# Tire esta marca quando a #14 estiver pronta: com strict=True, o pytest acusa quando passar.
pytestmark = pytest.mark.xfail(
    raises=NotImplementedError, strict=True, reason="FakeProvider é implementado na #14"
)

MESSAGES = [Message("user", "Por onde começo?")]
SYSTEM = [SystemBlock("Você é um tutor.", cache=True)]


def test_chat_returns_replies_in_order() -> None:
    fake = FakeProvider(["primeira", "segunda"])

    first = fake.chat(MESSAGES, SYSTEM, Model.HINT, 100)
    second = fake.chat(MESSAGES, SYSTEM, Model.HINT, 100)

    assert first.text == "primeira"
    assert second.text == "segunda"
    assert first.usage == FAKE_USAGE
    assert first.stop_reason == FAKE_STOP_REASON


def test_chat_records_the_call() -> None:
    fake = FakeProvider(["ok"])
    messages = list(MESSAGES)

    fake.chat(messages, SYSTEM, Model.REVIEW, 512)
    messages.append(Message("assistant", "alterado depois"))

    (call,) = fake.calls
    assert call.messages == MESSAGES
    assert call.system == SYSTEM
    assert call.model is Model.REVIEW
    assert call.max_tokens == 512
    assert call.streamed is False


def test_stream_splits_reply_into_chunks_and_ends_with_usage() -> None:
    usage = Usage(input_tokens=7, output_tokens=3)
    fake = FakeProvider(["abcdefghij"], chunk_size=4, usage=usage)

    events = list(fake.stream(MESSAGES, SYSTEM, Model.HINT, 100))

    assert events == [
        TextDelta("abcd"),
        TextDelta("efgh"),
        TextDelta("ij"),
        StreamEnd(usage, FAKE_STOP_REASON),
    ]
    assert fake.calls[0].streamed is True


def test_chat_without_replies_raises_llm_error() -> None:
    fake = FakeProvider([])

    with pytest.raises(LLMError):
        fake.chat(MESSAGES, SYSTEM, Model.HINT, 100)


def test_stream_without_replies_raises_llm_error() -> None:
    fake = FakeProvider([])

    with pytest.raises(LLMError):
        list(fake.stream(MESSAGES, SYSTEM, Model.HINT, 100))
