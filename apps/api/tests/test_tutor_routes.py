"""Rotas do tutor (#16). O LLM é sempre o `FakeProvider`: nenhum teste chama a rede."""

import json
from collections.abc import Iterator
from datetime import timedelta
from typing import Any

import pytest
from fastapi.testclient import TestClient
from sqlmodel import Session, select

from app.config import Settings, get_settings
from app.db.models import ProblemProgress, TutorKind, TutorMessage, TutorRole, User, utcnow
from app.llm.dependencies import get_llm_provider
from app.llm.fake_provider import FAKE_USAGE, FakeProvider
from app.llm.types import Message, Model, Usage
from app.main import app
from app.modules.tutor.service import MAX_HISTORY_MESSAGES, to_history
from app.tutor.context import REVIEW_QUESTION

SLUG = "two-sum"
FAKE_TOKENS = FAKE_USAGE.input_tokens + FAKE_USAGE.output_tokens


def _context(**overrides: object) -> dict[str, object]:
    base: dict[str, object] = {
        "problemSlug": SLUG,
        "title": "Soma de Dois",
        "statement": "Ache dois índices cuja soma dá o alvo.",
        "openedSteps": ["Entenda o problema.", "Pense na força bruta."],
        "lang": "ts",
        "code": "function twoSum() { return []; }",
        "testSummary": "2 de 3 casos passaram.",
    }
    return base | overrides


def _chat(**overrides: object) -> dict[str, object]:
    return _context(message="Por onde eu começo?") | overrides


def _events(body: str) -> list[tuple[str, dict[str, Any]]]:
    """Lê o corpo `text/event-stream` como uma lista de (evento, dados)."""
    events: list[tuple[str, dict[str, Any]]] = []
    for block in body.strip().split("\n\n"):
        name, data = "message", ""
        for line in block.splitlines():
            if line.startswith("event: "):
                name = line.removeprefix("event: ")
            elif line.startswith("data: "):
                data += line.removeprefix("data: ")
        if data:  # os comentários de keepalive (": ping") não têm dados
            events.append((name, json.loads(data)))
    return events


def _messages(session: Session) -> list[TutorMessage]:
    session.expire_all()
    query = select(TutorMessage).order_by(TutorMessage.created_at, TutorMessage.id)
    return list(session.exec(query).all())


def _hints_used(session: Session) -> int | None:
    session.expire_all()
    progress = session.exec(
        select(ProblemProgress).where(ProblemProgress.problem_slug == SLUG)
    ).first()
    return progress.hints_used if progress else None


@pytest.fixture
def fake_llm() -> Iterator[FakeProvider]:
    """Troca o provider da Anthropic pelo fake. Os testes põem as respostas em `fake.replies`."""
    fake = FakeProvider([])
    app.dependency_overrides[get_llm_provider] = lambda: fake
    yield fake
    app.dependency_overrides.pop(get_llm_provider, None)


def _use_settings(settings: Settings, **update: object) -> None:
    changed = settings.model_copy(update=update)
    app.dependency_overrides[get_settings] = lambda: changed


def _seed_tokens(session: Session, user: User, tokens: int, age: timedelta) -> None:
    assert user.id is not None
    session.add(
        TutorMessage(
            user_id=user.id,
            problem_slug="outro-problema",
            role=TutorRole.ASSISTANT,
            content="dica antiga",
            input_tokens=tokens,
            output_tokens=0,
            created_at=utcnow() - age,
        )
    )
    session.commit()


# --- Autenticação e configuração ------------------------------------------------------------


def test_requires_login(client: TestClient) -> None:
    assert client.post("/tutor/chat", json=_chat()).status_code == 401
    assert client.post("/tutor/review", json=_context()).status_code == 401


def test_without_api_key_returns_503(auth_client: TestClient, settings: Settings) -> None:
    # O provedor fica explícito: o `Settings` lê o `.env`, que pode ter `LLM_PROVIDER=gemini`.
    _use_settings(settings, llm_provider="anthropic", anthropic_api_key=None)

    resp = auth_client.post("/tutor/chat", json=_chat())

    assert resp.status_code == 503
    assert resp.json()["error"]["code"] == "TUTOR_NOT_CONFIGURED"


# --- Chat ------------------------------------------------------------------------------------


def test_chat_streams_the_answer_and_records_it(
    auth_client: TestClient, fake_llm: FakeProvider, session: Session
) -> None:
    fake_llm.replies.append("O que a força bruta compara?")

    resp = auth_client.post("/tutor/chat", json=_chat())

    assert resp.status_code == 200
    assert resp.headers["content-type"].startswith("text/event-stream")
    events = _events(resp.text)
    deltas = [data["text"] for name, data in events if name == "delta"]
    assert "".join(deltas) == "O que a força bruta compara?"
    assert len(deltas) > 1  # chegou em pedaços
    assert events[-1] == ("done", {"stopReason": "end_turn", "hintsUsed": 1})

    [call] = fake_llm.calls
    assert call.model == Model.HINT
    assert call.streamed is True

    question, answer = _messages(session)
    assert (question.role, question.kind) == (TutorRole.USER, TutorKind.CHAT)
    assert question.content == "Por onde eu começo?"  # só a pergunta, sem o código
    assert question.step_index == 1
    assert question.input_tokens is None
    assert (answer.role, answer.content) == (TutorRole.ASSISTANT, "O que a força bruta compara?")
    assert (answer.input_tokens, answer.output_tokens) == (100, 20)
    assert _hints_used(session) == 1


def test_chat_counts_cache_tokens_as_input(
    auth_client: TestClient, fake_llm: FakeProvider, session: Session
) -> None:
    fake_llm.replies.append("Dica.")
    fake_llm.usage = Usage(
        input_tokens=10, output_tokens=5, cache_read_tokens=300, cache_write_tokens=40
    )

    auth_client.post("/tutor/chat", json=_chat())

    answer = _messages(session)[-1]
    assert (answer.input_tokens, answer.output_tokens) == (350, 5)


def test_chat_without_opened_steps_has_no_step_index(
    auth_client: TestClient, fake_llm: FakeProvider, session: Session
) -> None:
    fake_llm.replies.append("Dica.")

    auth_client.post("/tutor/chat", json=_chat(openedSteps=[]))

    assert all(m.step_index is None for m in _messages(session))


def test_second_chat_sends_the_previous_turns_as_history(
    auth_client: TestClient, fake_llm: FakeProvider, session: Session
) -> None:
    fake_llm.replies.extend(["Primeira dica.", "Segunda dica."])

    auth_client.post("/tutor/chat", json=_chat(message="Pergunta 1"))
    resp = auth_client.post("/tutor/chat", json=_chat(message="Pergunta 2"))

    assert _events(resp.text)[-1][1]["hintsUsed"] == 2
    messages = fake_llm.calls[-1].messages
    assert messages[:2] == [Message("user", "Pergunta 1"), Message("assistant", "Primeira dica.")]
    assert messages[2].role == "user"
    assert "<pergunta>Pergunta 2</pergunta>" in messages[2].content
    assert "function twoSum()" in messages[2].content  # o código vai só na mensagem nova
    assert _hints_used(session) == 2


def test_history_ignores_reviews_other_problems_and_other_users(
    auth_client: TestClient, fake_llm: FakeProvider, session: Session, user: User
) -> None:
    other = User(github_id=202, github_login="outra-pessoa")
    session.add(other)
    session.commit()
    assert user.id is not None and other.id is not None
    for owner, slug, kind in [
        (user.id, SLUG, TutorKind.REVIEW),
        (user.id, "outro-problema", TutorKind.CHAT),
        (other.id, SLUG, TutorKind.CHAT),
    ]:
        session.add(
            TutorMessage(
                user_id=owner, problem_slug=slug, role=TutorRole.USER, content="x", kind=kind
            )
        )
    session.commit()
    fake_llm.replies.append("Dica.")

    auth_client.post("/tutor/chat", json=_chat())

    assert len(fake_llm.calls[-1].messages) == 1


def test_provider_error_mid_stream_sends_error_event_and_records_nothing(
    auth_client: TestClient, fake_llm: FakeProvider, session: Session
) -> None:
    # Sem respostas roteirizadas, o fake levanta `LLMError` (o provedor fora do ar).
    resp = auth_client.post("/tutor/chat", json=_chat())

    assert resp.status_code == 200  # o stream já tinha aberto
    [(name, data)] = _events(resp.text)
    assert name == "error"
    assert data["code"] == "TUTOR_UNAVAILABLE"
    assert data["message"]
    assert _messages(session) == []
    assert not _hints_used(session)


@pytest.mark.parametrize("message", ["", "   \n  "])
def test_chat_rejects_blank_message(
    auth_client: TestClient, fake_llm: FakeProvider, message: str
) -> None:
    resp = auth_client.post("/tutor/chat", json=_chat(message=message))

    assert resp.status_code == 422
    assert fake_llm.calls == []


# --- Revisão ---------------------------------------------------------------------------------


def test_review_returns_the_text_and_does_not_count_as_hint(
    auth_client: TestClient, fake_llm: FakeProvider, session: Session
) -> None:
    fake_llm.replies.append("Está O(n²); dá para fazer em O(n) com um hash map.")

    resp = auth_client.post("/tutor/review", json=_context())

    assert resp.status_code == 200
    assert resp.json() == {
        "text": "Está O(n²); dá para fazer em O(n) com um hash map.",
        "stopReason": "end_turn",
    }
    [call] = fake_llm.calls
    assert (call.model, call.streamed) == (Model.REVIEW, False)
    question, answer = _messages(session)
    assert {question.kind, answer.kind} == {TutorKind.REVIEW}
    assert question.content == REVIEW_QUESTION
    assert answer.input_tokens == FAKE_USAGE.input_tokens
    assert _hints_used(session) is None  # nem criou progresso


def test_review_provider_error_returns_502(
    auth_client: TestClient, fake_llm: FakeProvider, session: Session
) -> None:
    resp = auth_client.post("/tutor/review", json=_context())

    assert resp.status_code == 502
    assert resp.json()["error"]["code"] == "TUTOR_UNAVAILABLE"
    assert _messages(session) == []


# --- Limite de uso ---------------------------------------------------------------------------


def test_hourly_limit_returns_429_without_calling_the_llm(
    auth_client: TestClient,
    fake_llm: FakeProvider,
    session: Session,
    user: User,
    settings: Settings,
) -> None:
    _use_settings(settings, tutor_hourly_token_limit=1000, tutor_daily_token_limit=10_000)
    _seed_tokens(session, user, 1000, age=timedelta(minutes=30))
    fake_llm.replies.append("Dica.")

    for resp in (
        auth_client.post("/tutor/chat", json=_chat()),
        auth_client.post("/tutor/review", json=_context()),
    ):
        assert resp.status_code == 429
        error = resp.json()["error"]
        assert error["code"] == "TUTOR_LIMIT_REACHED"
        assert error["details"]["window"] == "hour"
        assert error["details"]["used"] == 1000
        assert error["details"]["limit"] == 1000
        assert "retryAt" in error["details"]
    assert fake_llm.calls == []


def test_daily_limit_returns_429(
    auth_client: TestClient,
    fake_llm: FakeProvider,
    session: Session,
    user: User,
    settings: Settings,
) -> None:
    _use_settings(settings, tutor_hourly_token_limit=1000, tutor_daily_token_limit=1500)
    _seed_tokens(session, user, 1500, age=timedelta(hours=5))  # fora da janela de 1 h

    resp = auth_client.post("/tutor/chat", json=_chat())

    assert resp.status_code == 429
    assert resp.json()["error"]["details"]["window"] == "day"


def test_tokens_older_than_a_day_do_not_count(
    auth_client: TestClient,
    fake_llm: FakeProvider,
    session: Session,
    user: User,
    settings: Settings,
) -> None:
    _use_settings(settings, tutor_hourly_token_limit=1000, tutor_daily_token_limit=1500)
    _seed_tokens(session, user, 50_000, age=timedelta(hours=25))
    _seed_tokens(session, user, 1500 - FAKE_TOKENS, age=timedelta(hours=2))
    fake_llm.replies.extend(["Dica 1.", "Dica 2."])

    first = auth_client.post("/tutor/chat", json=_chat())
    second = auth_client.post("/tutor/chat", json=_chat())

    assert _events(first.text)[-1][0] == "done"
    assert second.status_code == 429  # a primeira dica levou o uso até o teto


# --- Histórico (unitário) --------------------------------------------------------------------


def _row(role: TutorRole, content: str) -> TutorMessage:
    return TutorMessage(user_id=1, problem_slug=SLUG, role=role, content=content)


def test_to_history_drops_leading_assistant_messages() -> None:
    rows = [
        _row(TutorRole.ASSISTANT, "resposta órfã"),
        _row(TutorRole.USER, "pergunta"),
        _row(TutorRole.ASSISTANT, "resposta"),
    ]

    assert to_history(rows) == [Message("user", "pergunta"), Message("assistant", "resposta")]


def test_history_is_capped_at_the_most_recent_messages(
    auth_client: TestClient, fake_llm: FakeProvider, session: Session, user: User
) -> None:
    assert user.id is not None
    start = utcnow() - timedelta(hours=3)
    for i in range(MAX_HISTORY_MESSAGES + 5):
        role = TutorRole.USER if i % 2 == 0 else TutorRole.ASSISTANT
        session.add(
            TutorMessage(
                user_id=user.id,
                problem_slug=SLUG,
                role=role,
                content=f"m{i}",
                created_at=start + timedelta(seconds=i),
            )
        )
    session.commit()
    fake_llm.replies.append("Dica.")

    auth_client.post("/tutor/chat", json=_chat())

    history = fake_llm.calls[-1].messages[:-1]
    assert len(history) <= MAX_HISTORY_MESSAGES
    assert history[0].role == "user"
    assert history[-1].content == f"m{MAX_HISTORY_MESSAGES + 4}"


# --- Histórico (GET /tutor/history/{slug}) ---------------------------------------------------


def test_history_requires_login(client: TestClient) -> None:
    assert client.get(f"/tutor/history/{SLUG}").status_code == 401


def test_history_rejects_invalid_slug(auth_client: TestClient) -> None:
    assert auth_client.get("/tutor/history/Nao_Vale").status_code == 422


def test_history_is_empty_before_the_first_question(auth_client: TestClient) -> None:
    resp = auth_client.get(f"/tutor/history/{SLUG}")

    assert resp.status_code == 200
    assert resp.json() == []


def test_history_returns_the_chat_in_order(auth_client: TestClient, fake_llm: FakeProvider) -> None:
    fake_llm.replies.extend(["Primeira dica.", "Segunda dica."])
    auth_client.post("/tutor/chat", json=_chat(message="Pergunta 1"))
    auth_client.post("/tutor/chat", json=_chat(message="Pergunta 2"))

    resp = auth_client.get(f"/tutor/history/{SLUG}")

    assert resp.status_code == 200
    body = resp.json()
    assert [(m["role"], m["content"]) for m in body] == [
        ("user", "Pergunta 1"),
        ("assistant", "Primeira dica."),
        ("user", "Pergunta 2"),
        ("assistant", "Segunda dica."),
    ]
    assert all(set(m) == {"role", "content", "createdAt"} for m in body)


def test_history_shows_only_this_users_chat_on_this_problem(
    auth_client: TestClient, session: Session, user: User
) -> None:
    other = User(github_id=202, github_login="outra-pessoa")
    session.add(other)
    session.commit()
    assert user.id is not None and other.id is not None
    for owner, slug, kind, content in [
        (user.id, SLUG, TutorKind.CHAT, "minha"),
        (user.id, SLUG, TutorKind.REVIEW, "revisão"),
        (user.id, "outro-problema", TutorKind.CHAT, "outro problema"),
        (other.id, SLUG, TutorKind.CHAT, "de outra pessoa"),
    ]:
        session.add(
            TutorMessage(
                user_id=owner, problem_slug=slug, role=TutorRole.USER, content=content, kind=kind
            )
        )
    session.commit()

    body = auth_client.get(f"/tutor/history/{SLUG}").json()

    assert [m["content"] for m in body] == ["minha"]


def test_history_works_with_the_limit_reached_and_without_api_key(
    auth_client: TestClient, session: Session, user: User, settings: Settings
) -> None:
    _use_settings(
        settings,
        llm_provider="anthropic",
        anthropic_api_key=None,
        tutor_hourly_token_limit=1000,
        tutor_daily_token_limit=10_000,
    )
    _seed_tokens(session, user, 5000, timedelta(minutes=5))

    resp = auth_client.get(f"/tutor/history/{SLUG}")

    assert resp.status_code == 200
