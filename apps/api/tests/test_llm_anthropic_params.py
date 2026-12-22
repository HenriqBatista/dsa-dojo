"""Tradução dos nossos tipos para os parâmetros da Claude API (#14). Sem rede e sem o SDK."""

from app.llm.anthropic_provider import to_anthropic_params
from app.llm.types import Message, Model, SystemBlock


def test_model_and_max_tokens() -> None:
    params = to_anthropic_params([Message("user", "oi")], [], Model.HINT, 1024)

    assert params["model"] == "claude-haiku-5-5"
    assert params["max_tokens"] == 1024


def test_review_uses_sonnet() -> None:
    params = to_anthropic_params([Message("user", "oi")], [], Model.REVIEW, 1024)

    assert params["model"] == "claude-sonnet-5-5"


def test_cache_control_only_on_marked_blocks() -> None:
    system = [
        SystemBlock("prompt fixo", cache=True),
        SystemBlock("sem cache"),
        SystemBlock("problema", cache=True),
    ]

    params = to_anthropic_params([Message("user", "oi")], system, Model.HINT, 100)

    assert params["system"] == [
        {"type": "text", "text": "prompt fixo", "cache_control": {"type": "ephemeral"}},
        {"type": "text", "text": "sem cache"},
        {"type": "text", "text": "problema", "cache_control": {"type": "ephemeral"}},
    ]


def test_messages_keep_order_and_roles() -> None:
    messages = [
        Message("user", "Por onde começo?"),
        Message("assistant", "O que o problema pede?"),
        Message("user", "Dois números que somam o alvo."),
    ]

    params = to_anthropic_params(messages, [], Model.REVIEW, 100)

    assert params["messages"] == [
        {"role": "user", "content": "Por onde começo?"},
        {"role": "assistant", "content": "O que o problema pede?"},
        {"role": "user", "content": "Dois números que somam o alvo."},
    ]
