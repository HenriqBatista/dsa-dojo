from datetime import UTC, datetime, timedelta

import pytest
from fastapi.testclient import TestClient
from sqlmodel import Session, select

from app.db.models import ProblemProgress, User, utcnow
from app.modules.review.service import (
    REVIEW_WITH_HELP,
    REVIEW_WITHOUT_HELP,
    review_help,
    schedule_after_solve,
    schedule_from_solved_at,
    used_help,
)

SLUG = "two-sum"
T0 = datetime(2026, 12, 1, 12, 0, tzinfo=UTC)
HOUR = timedelta(hours=1)
HOUR_MS = 3_600_000


def _progress(**overrides: object) -> ProblemProgress:
    data: dict[str, object] = {"user_id": 1, "problem_slug": SLUG, "started_at": T0}
    return ProblemProgress.model_validate(data | overrides)


def _submission(**overrides: object) -> dict[str, object]:
    base: dict[str, object] = {
        "problemSlug": SLUG,
        "lang": "ts",
        "status": "ok",
        "passed": 3,
        "total": 3,
        "code": "return [];",
        "durationMs": 42,
    }
    return base | overrides


def _stored(session: Session, slug: str = SLUG) -> ProblemProgress:
    session.expire_all()
    query = select(ProblemProgress).where(ProblemProgress.problem_slug == slug)
    return session.exec(query).one()


def _assert_close(actual: datetime | None, expected: datetime) -> None:
    assert actual is not None
    assert abs(actual - expected) < timedelta(minutes=1)


# Regra (funções puras)


def test_first_solve_without_help_is_seven_days() -> None:
    progress = _progress()
    now = T0 + HOUR

    schedule_after_solve(progress, now)

    assert progress.next_review_at == now + REVIEW_WITHOUT_HELP


@pytest.mark.parametrize(
    "help_used",
    [
        {"opened_steps": {"0": 1000}},
        {"solution_opened_at": T0 + timedelta(minutes=5)},
        {"hints_used": 1},
    ],
    ids=["passo", "solução", "dica"],
)
def test_first_solve_with_help_is_three_days(help_used: dict[str, object]) -> None:
    progress = _progress(**help_used)
    now = T0 + HOUR

    schedule_after_solve(progress, now)

    assert progress.next_review_at == now + REVIEW_WITH_HELP


def test_help_after_solving_does_not_count() -> None:
    solved_at = T0 + HOUR
    progress = _progress(
        opened_steps={"0": 2 * HOUR_MS},
        solution_opened_at=T0 + 2 * HOUR,
        solved_at=solved_at,
    )

    assert not used_help(progress, None, solved_at)
    schedule_from_solved_at(progress)
    assert progress.next_review_at == solved_at + REVIEW_WITHOUT_HELP


def test_review_counts_only_help_after_due() -> None:
    due = T0 + timedelta(days=7)
    now = due + HOUR
    # O passo e a solução foram abertos na primeira resolução, antes do vencimento.
    progress = _progress(
        opened_steps={"0": 1000},
        solution_opened_at=T0 + timedelta(minutes=5),
        hints_used=2,
        solved_at=T0 + HOUR,
        next_review_at=due,
    )

    schedule_after_solve(progress, now)

    assert progress.next_review_at == now + REVIEW_WITHOUT_HELP


def test_review_with_new_step_is_three_days() -> None:
    due = T0 + timedelta(days=7)
    now = due + 2 * HOUR
    step_after_due = int((due + HOUR - T0) / timedelta(milliseconds=1))
    progress = _progress(
        opened_steps={"0": 1000, "1": step_after_due},
        solved_at=T0 + HOUR,
        next_review_at=due,
    )

    schedule_after_solve(progress, now)

    assert progress.next_review_at == now + REVIEW_WITH_HELP


def test_review_with_reopened_step_is_three_days() -> None:
    due = T0 + timedelta(days=7)
    now = due + 2 * HOUR
    reopened = int((due + HOUR - T0) / timedelta(milliseconds=1))
    # O passo foi aberto na primeira resolução e reaberto depois do vencimento.
    progress = _progress(
        opened_steps={"0": 1000},
        steps_last_opened={"0": reopened},
        solved_at=T0 + HOUR,
        next_review_at=due,
    )

    schedule_after_solve(progress, now)

    assert progress.next_review_at == now + REVIEW_WITH_HELP


def test_review_with_reopened_solution_is_three_days() -> None:
    due = T0 + timedelta(days=7)
    now = due + 2 * HOUR
    progress = _progress(
        solution_opened_at=T0 + timedelta(minutes=5),
        solution_last_opened_at=due + HOUR,
        solved_at=T0 + HOUR,
        next_review_at=due,
    )

    schedule_after_solve(progress, now)

    assert progress.next_review_at == now + REVIEW_WITH_HELP


def test_first_solve_ignores_reopenings_after_solving() -> None:
    solved_at = T0 + HOUR
    progress = _progress(
        opened_steps={"0": 1000},
        steps_last_opened={"0": 3 * HOUR_MS},
        solved_at=solved_at,
    )

    # A primeira abertura (antes de resolver) é o que conta: houve ajuda.
    assert used_help(progress, None, solved_at)


def test_review_help_lists_only_what_was_opened_after_due() -> None:
    due = T0 + timedelta(days=7)
    reopened = int((due + HOUR - T0) / timedelta(milliseconds=1))
    progress = _progress(
        opened_steps={"0": 1000, "1": 2000},
        steps_last_opened={"0": reopened, "1": 2000},
        solution_opened_at=T0 + timedelta(minutes=5),
        solved_at=T0 + HOUR,
        next_review_at=due,
    )

    help_out = review_help(progress, due + 2 * HOUR)

    assert help_out is not None
    assert help_out.due_at == due
    assert help_out.opened_steps == {"0": reopened}
    assert help_out.solution_opened_at_ms is None
    # Antes de vencer não há revisão em andamento.
    assert review_help(progress, due - HOUR) is None


def test_solve_before_due_keeps_the_date() -> None:
    due = T0 + timedelta(days=7)
    progress = _progress(solved_at=T0 + HOUR, next_review_at=due)

    schedule_after_solve(progress, T0 + timedelta(days=2))

    assert progress.next_review_at == due


# Pela API


def test_queue_requires_login(client: TestClient) -> None:
    assert client.get("/review/queue").status_code == 401


def test_first_green_submission_schedules(auth_client: TestClient, session: Session) -> None:
    auth_client.post("/submissions", json=_submission(passed=1))
    assert _stored(session).next_review_at is None

    auth_client.post("/submissions", json=_submission())

    _assert_close(_stored(session).next_review_at, utcnow() + REVIEW_WITHOUT_HELP)


def test_first_green_submission_with_step_is_three_days(
    auth_client: TestClient, session: Session
) -> None:
    auth_client.post(f"/progress/{SLUG}/steps/0")
    auth_client.post("/submissions", json=_submission())

    _assert_close(_stored(session).next_review_at, utcnow() + REVIEW_WITH_HELP)


def test_green_before_due_keeps_the_date(auth_client: TestClient, session: Session) -> None:
    auth_client.post("/submissions", json=_submission())
    first = _stored(session).next_review_at

    auth_client.post("/submissions", json=_submission())

    assert _stored(session).next_review_at == first


def test_green_after_due_reschedules(auth_client: TestClient, session: Session) -> None:
    auth_client.post(f"/progress/{SLUG}/steps/0")
    auth_client.post("/submissions", json=_submission())
    # Faz a revisão vencer: tudo aconteceu 3 dias atrás.
    progress = _stored(session)
    progress.started_at -= timedelta(days=3, hours=1)
    progress.solved_at = utcnow() - timedelta(days=3)
    progress.next_review_at = utcnow() - HOUR
    session.add(progress)
    session.commit()

    auth_client.post("/submissions", json=_submission(passed=1))
    still_due = _stored(session).next_review_at
    assert still_due is not None and still_due < utcnow()  # vermelho não reagenda

    auth_client.post("/submissions", json=_submission())
    # O passo foi aberto antes do vencimento: esta revisão foi sem ajuda.
    _assert_close(_stored(session).next_review_at, utcnow() + REVIEW_WITHOUT_HELP)


def test_queue_splits_due_and_upcoming(
    auth_client: TestClient, session: Session, user: User
) -> None:
    assert user.id is not None
    other = User(github_id=202, github_login="outra-pessoa")
    session.add(other)
    session.commit()
    session.refresh(other)
    assert other.id is not None
    now = utcnow()
    rows = [
        (user.id, "contains-duplicate", now - timedelta(days=1)),
        (user.id, "two-sum", now - timedelta(days=2)),
        (user.id, "valid-anagram", now + timedelta(days=4)),
        (user.id, "never-solved", None),
        (other.id, "group-anagrams", now - timedelta(days=1)),
    ]
    for user_id, slug, next_review_at in rows:
        session.add(
            ProblemProgress(user_id=user_id, problem_slug=slug, next_review_at=next_review_at)
        )
    session.commit()

    resp = auth_client.get("/review/queue")

    assert resp.status_code == 200
    body = resp.json()
    assert [item["problemSlug"] for item in body["due"]] == ["two-sum", "contains-duplicate"]
    assert [item["problemSlug"] for item in body["upcoming"]] == ["valid-anagram"]
    assert set(body["due"][0]) == {"problemSlug", "dueAt"}


def test_import_schedules_solved_problems(auth_client: TestClient, session: Session) -> None:
    t0 = 1_750_000_000_000
    payload = {
        "problems": [
            {"problemSlug": SLUG, "startedAt": t0, "openedSteps": {"0": 1000}, "solvedAt": 60_000},
            {"problemSlug": "valid-anagram", "startedAt": t0, "solvedAt": 60_000},
            {"problemSlug": "contains-duplicate", "startedAt": t0},
        ]
    }

    auth_client.post("/progress/import", json=payload)

    solved_at = datetime.fromtimestamp((t0 + 60_000) / 1000, UTC)
    assert _stored(session, SLUG).next_review_at == solved_at + REVIEW_WITH_HELP
    assert _stored(session, "valid-anagram").next_review_at == solved_at + REVIEW_WITHOUT_HELP
    assert _stored(session, "contains-duplicate").next_review_at is None


def test_import_with_earlier_solve_reschedules_first_review(
    auth_client: TestClient, session: Session
) -> None:
    # Resolvido com login (dia 5): revisão no dia 12.
    auth_client.post("/submissions", json=_submission())
    server_solved = _stored(session).solved_at
    assert server_solved is not None
    # Resolvido sem login 4 dias antes (dia 1), sem ajuda: a revisão passa para o dia 8.
    local_start = server_solved - timedelta(days=4, hours=1)
    t0 = int(local_start.timestamp() * 1000)
    payload = {"problems": [{"problemSlug": SLUG, "startedAt": t0, "solvedAt": HOUR_MS}]}

    auth_client.post("/progress/import", json=payload)

    progress = _stored(session)
    assert progress.solved_at is not None and progress.solved_at < server_solved
    assert progress.next_review_at == progress.solved_at + REVIEW_WITHOUT_HELP


def test_import_with_earlier_solve_keeps_a_done_review() -> None:
    solved_at = T0 + timedelta(days=5)
    # Já houve revisão: o reagendamento partiu de um envio depois do vencimento.
    rescheduled = solved_at + REVIEW_WITHOUT_HELP + HOUR + REVIEW_WITHOUT_HELP
    progress = _progress(solved_at=T0 + HOUR, next_review_at=rescheduled)

    schedule_from_solved_at(progress, previous_solved_at=solved_at)

    assert progress.next_review_at == rescheduled


def _make_review_due(session: Session) -> None:
    """Faz a revisão vencer: tudo aconteceu 3 dias atrás."""
    progress = _stored(session)
    shift = timedelta(days=3, hours=1)
    progress.started_at -= shift
    progress.solution_opened_at = (
        progress.solution_opened_at - shift if progress.solution_opened_at else None
    )
    progress.solution_last_opened_at = progress.solution_opened_at
    progress.solved_at = utcnow() - timedelta(days=3)
    progress.next_review_at = utcnow() - HOUR
    session.add(progress)
    session.commit()


def test_reopening_solution_in_review_counts_as_help(
    auth_client: TestClient, session: Session
) -> None:
    auth_client.post(f"/progress/{SLUG}/solution")
    auth_client.post("/submissions", json=_submission())
    _make_review_due(session)

    body = auth_client.get(f"/progress/{SLUG}").json()
    # Na revisão, a solução vista antes do vencimento aparece fechada.
    assert body["review"]["solutionOpenedAtMs"] is None
    assert body["solutionOpenedAtMs"] is not None

    reopened = auth_client.post(f"/progress/{SLUG}/solution").json()
    assert reopened["review"]["solutionOpenedAtMs"] is not None
    assert reopened["solutionOpenedAtMs"] == body["solutionOpenedAtMs"]  # a primeira fica

    done = auth_client.post("/submissions", json=_submission()).json()
    _assert_close(_stored(session).next_review_at, utcnow() + REVIEW_WITH_HELP)
    assert done["review"] is None


def test_progress_without_due_review_has_no_review(auth_client: TestClient) -> None:
    body = auth_client.post("/submissions", json=_submission()).json()

    assert body["review"] is None
