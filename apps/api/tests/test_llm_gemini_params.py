"""Tradução dos nossos tipos para os argumentos do SDK do Gemini, e da resposta de volta (#50).

Sem rede: só funções puras e os tipos do SDK.
"""

import pytest
from google.genai import types

from app.llm.gemini_provider import (
    HINT_THINKING_LEVEL,
    GeminiProvider,
    _to_stop_reason,
    _to_usage,
    to_gemini_params,
)
from app.llm.types import Message, Model, SystemBlock, Usage

# --- to_gemini_params -----------------------------------------------------------------------


def test_model_and_max_tokens() -> None:
    params = to_gemini_params([Message("user", "oi")], [], "gemini-teste", 1024)

    assert params["model"] == "gemini-teste"
    assert params["config"]["max_output_tokens"] == 1024


def test_roles_are_translated_in_order() -> None:
    messages = [
        Message("user", "Por onde começo?"),
        Message("assistant", "O que o problema pede?"),
        Message("user", "Dois números que somam o alvo."),
    ]

    params = to_gemini_params(messages, [], "gemini-teste", 100)

    assert params["contents"] == [
        {"role": "user", "parts": [{"text": "Por onde começo?"}]},
        {"role": "model", "parts": [{"text": "O que o problema pede?"}]},
        {"role": "user", "parts": [{"text": "Dois números que somam o alvo."}]},
    ]


def test_system_blocks_are_joined_in_order_and_cache_is_ignored() -> None:
    system = [SystemBlock("prompt fixo", cache=True), SystemBlock("problema"), SystemBlock("fim")]

    params = to_gemini_params([Message("user", "oi")], system, "gemini-teste", 100)

    assert params["config"]["system_instruction"] == "prompt fixo\n\nproblema\n\nfim"
    assert "cache_control" not in params["config"]


def test_without_system_the_key_is_left_out() -> None:
    params = to_gemini_params([Message("user", "oi")], [], "gemini-teste", 100)

    assert "system_instruction" not in params["config"]


def test_thinking_level_goes_to_the_config() -> None:
    params = to_gemini_params(
        [Message("user", "oi")], [], "gemini-teste", 100, types.ThinkingLevel.MINIMAL
    )

    # Nível, e não `thinking_budget`: o Gemini 3 responde 400 a `thinking_budget=0`.
    assert params["config"]["thinking_config"] == {"thinking_level": types.ThinkingLevel.MINIMAL}


def test_without_thinking_level_the_model_default_is_kept() -> None:
    params = to_gemini_params([Message("user", "oi")], [], "gemini-teste", 100)

    assert "thinking_config" not in params["config"]


# --- GeminiProvider._params: tarefa → modelo --------------------------------------------------


def test_each_task_uses_its_model_and_only_the_hint_turns_thinking_off() -> None:
    provider = GeminiProvider("gemini-teste", hint_model="flash", review_model="pro")
    messages = [Message("user", "oi")]

    hint = provider._params(messages, [], Model.HINT, 100)
    review = provider._params(messages, [], Model.REVIEW, 100)

    assert hint["model"] == "flash"
    assert hint["config"]["thinking_config"] == {"thinking_level": HINT_THINKING_LEVEL}
    assert review["model"] == "pro"
    assert "thinking_config" not in review["config"]


# --- _to_usage --------------------------------------------------------------------------------


def test_usage_discounts_the_cache_and_adds_the_thinking() -> None:
    metadata = types.GenerateContentResponseUsageMetadata(
        prompt_token_count=1000,
        cached_content_token_count=800,
        candidates_token_count=50,
        thoughts_token_count=30,
    )

    assert _to_usage(metadata) == Usage(
        input_tokens=200, output_tokens=80, cache_read_tokens=800, cache_write_tokens=0
    )


def test_missing_usage_fields_count_as_zero() -> None:
    metadata = types.GenerateContentResponseUsageMetadata(prompt_token_count=10)

    assert _to_usage(metadata) == Usage(input_tokens=10, output_tokens=0)
    assert _to_usage(None) == Usage(input_tokens=0, output_tokens=0)


# --- _to_stop_reason --------------------------------------------------------------------------


@pytest.mark.parametrize(
    ("reason", "expected"),
    [
        (types.FinishReason.STOP, "end_turn"),
        (types.FinishReason.MAX_TOKENS, "max_tokens"),
        (types.FinishReason.SAFETY, "safety"),
        (None, "end_turn"),
    ],
)
def test_stop_reason_uses_the_api_vocabulary(
    reason: types.FinishReason | None, expected: str
) -> None:
    assert _to_stop_reason(reason) == expected
