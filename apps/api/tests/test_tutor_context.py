"""Montagem do contexto do tutor (#15): a ordem que deixa o prompt caching funcionar."""

from dataclasses import replace

import pytest

from app.db.models import Lang
from app.llm.types import Message
from app.tutor.context import (
    NO_STEPS_OPENED,
    PROBLEM_TAG,
    QUESTION_TAG,
    TEST_RESULTS_TAG,
    USER_CODE_TAG,
    TutorContext,
    build_messages,
    build_review_messages,
    build_system,
)
from app.tutor.prompts import REVIEW_SYSTEM_PROMPT, SOCRATIC_SYSTEM_PROMPT

CTX = TutorContext(
    problem_slug="two-sum",
    title="Soma de Dois",
    statement="Dado um array de inteiros e um alvo, devolva os índices de dois números...",
    opened_steps=["Entender: o que entra e o que sai?", "Força bruta: testar todos os pares."],
    lang=Lang.TS,
    code="function twoSum(nums: number[], target: number) {}",
    test_summary="2 de 3 casos passaram. Falhou: nums=[3,3], target=6.",
)


def test_system_has_fixed_prompt_then_problem_both_cached() -> None:
    prompt_block, problem_block = build_system(CTX)

    assert prompt_block.text == SOCRATIC_SYSTEM_PROMPT
    assert prompt_block.cache is True
    assert problem_block.cache is True
    assert f"<{PROBLEM_TAG}" in problem_block.text
    assert CTX.title in problem_block.text
    assert CTX.statement in problem_block.text


def test_system_lists_opened_steps_in_order() -> None:
    _, problem_block = build_system(CTX)

    first, second = CTX.opened_steps
    assert first in problem_block.text
    assert problem_block.text.index(first) < problem_block.text.index(second)


def test_system_accepts_another_prompt() -> None:
    prompt_block, _ = build_system(CTX, REVIEW_SYSTEM_PROMPT)

    assert prompt_block.text == REVIEW_SYSTEM_PROMPT


def test_system_does_not_change_when_code_or_tests_change() -> None:
    """O prefixo estável é o que faz o cache acertar: digitar código não pode mudar o system."""
    edited = replace(CTX, code="function twoSum() { return [0, 1] }", test_summary=None)

    assert build_system(edited) == build_system(CTX)
    assert CTX.code not in "".join(block.text for block in build_system(CTX))


def test_messages_keep_history_and_append_user_turn() -> None:
    history = [Message("user", "Por onde começo?"), Message("assistant", "O que o problema pede?")]

    messages = build_messages(CTX, history, "Uso um hash map?")

    assert messages[:2] == history
    assert len(messages) == 3
    assert messages[-1].role == "user"


def test_last_message_has_code_tests_and_question_tagged() -> None:
    last = build_messages(CTX, [], "Uso um hash map?")[-1].content

    assert f"<{USER_CODE_TAG}" in last
    assert CTX.code in last
    assert f'lang="{CTX.lang}"' in last
    assert f"<{TEST_RESULTS_TAG}>" in last
    assert CTX.test_summary is not None and CTX.test_summary in last
    assert f"<{QUESTION_TAG}>Uso um hash map?</{QUESTION_TAG}>" in last
    assert last.index(CTX.code) < last.index("Uso um hash map?")


def test_last_message_without_tests_has_no_test_tag() -> None:
    last = build_messages(replace(CTX, test_summary=None), [], "E agora?")[-1].content

    assert TEST_RESULTS_TAG not in last


def test_review_messages_are_a_single_user_turn_with_the_code() -> None:
    (message,) = build_review_messages(CTX)

    assert message.role == "user"
    assert CTX.code in message.content
    assert f"<{QUESTION_TAG}>" in message.content


def test_system_without_opened_steps_says_so() -> None:
    _, problem_block = build_system(replace(CTX, opened_steps=[]))

    assert NO_STEPS_OPENED in problem_block.text


def test_opening_a_step_changes_only_the_problem_block() -> None:
    """O bloco 1 é o mesmo em todos os momentos: abrir um passo só invalida o cache do bloco 2."""
    more_steps = replace(CTX, opened_steps=[*CTX.opened_steps, "Gargalo: o loop de dentro."])

    prompt_before, problem_before = build_system(CTX)
    prompt_after, problem_after = build_system(more_steps)

    assert prompt_after == prompt_before
    assert problem_after != problem_before


def test_review_messages_without_tests_have_no_test_tag() -> None:
    (message,) = build_review_messages(replace(CTX, test_summary=None))

    assert TEST_RESULTS_TAG not in message.content


@pytest.mark.parametrize("prompt", [SOCRATIC_SYSTEM_PROMPT, REVIEW_SYSTEM_PROMPT])
def test_prompts_are_written_and_mention_the_user_tags(prompt: str) -> None:
    """Guarda contra placeholder e contra renomear uma tag em `context.py` sem mudar o prompt."""
    assert "TODO" not in prompt
    for tag in (USER_CODE_TAG, TEST_RESULTS_TAG, QUESTION_TAG):
        assert f"<{tag}>" in prompt
