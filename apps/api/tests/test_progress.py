from datetime import UTC, datetime, timedelta

from fastapi.testclient import TestClient
from sqlmodel import Session, select

from app.db.models import Lang, ProblemProgress, Submission, SubmissionStatus, User
from app.modules.progress.service import from_epoch_ms

SLUG = "two-sum"
T0 = 1_750_000_000_000  # um epoch em ms qualquer


def _local_submission(submitted_at: int, **overrides: object) -> dict[str, object]:
    base: dict[str, object] = {
        "at": 0,
        "submittedAt": submitted_at,
        "lang": "ts",
        "status": "ok",
        "passed": 3,
        "total": 3,
        "openedSteps": 1,
        "solutionOpened": False,
        "code": "return [];",
        "durationMs": 12,
    }
    return base | overrides


def test_routes_require_login(client: TestClient) -> None:
    assert client.get("/progress").status_code == 401
    assert client.get(f"/progress/{SLUG}").status_code == 401
    assert client.post(f"/progress/{SLUG}").status_code == 401
    assert client.post(f"/progress/{SLUG}/steps/0").status_code == 401
    assert client.post("/progress/import", json={"problems": []}).status_code == 401


def test_get_before_start_is_404(auth_client: TestClient) -> None:
    resp = auth_client.get(f"/progress/{SLUG}")

    assert resp.status_code == 404
    assert resp.json()["error"]["code"] == "PROGRESS_NOT_FOUND"


def test_start_creates_then_is_idempotent(auth_client: TestClient) -> None:
    first = auth_client.post(f"/progress/{SLUG}")
    second = auth_client.post(f"/progress/{SLUG}")

    assert first.status_code == 201
    assert second.status_code == 200
    body = first.json()
    assert body["problemSlug"] == SLUG
    assert body["openedSteps"] == {}
    assert body["solutionOpenedAtMs"] is None
    assert body["solvedAtMs"] is None
    assert body["hintsUsed"] == 0
    assert body["submissions"] == []
    assert second.json()["startedAt"] == body["startedAt"]


def test_open_step_keeps_first_instant(auth_client: TestClient, session: Session) -> None:
    auth_client.post(f"/progress/{SLUG}")
    progress = session.exec(select(ProblemProgress)).one()
    progress.started_at -= timedelta(seconds=5)
    session.add(progress)
    session.commit()

    first = auth_client.post(f"/progress/{SLUG}/steps/2").json()
    again = auth_client.post(f"/progress/{SLUG}/steps/2").json()

    assert set(first["openedSteps"]) == {"2"}
    assert first["openedSteps"]["2"] >= 5000
    assert again["openedSteps"] == first["openedSteps"]


def test_open_steps_in_sequence_keeps_all(auth_client: TestClient) -> None:
    # Cada pedido relê o progresso travado: o segundo passo não apaga o primeiro.
    auth_client.post(f"/progress/{SLUG}/steps/0")
    body = auth_client.post(f"/progress/{SLUG}/steps/1").json()

    assert set(body["openedSteps"]) == {"0", "1"}


def test_open_step_rejects_out_of_range_index(auth_client: TestClient) -> None:
    assert auth_client.post(f"/progress/{SLUG}/steps/100").status_code == 422
    assert auth_client.post(f"/progress/{SLUG}/steps/-1").status_code == 422


def test_invalid_slug_is_422(auth_client: TestClient) -> None:
    assert auth_client.post("/progress/Two_Sum").status_code == 422


def test_open_solution_is_idempotent(auth_client: TestClient) -> None:
    first = auth_client.post(f"/progress/{SLUG}/solution").json()
    again = auth_client.post(f"/progress/{SLUG}/solution").json()

    assert first["solutionOpenedAtMs"] is not None
    assert again["solutionOpenedAtMs"] == first["solutionOpenedAtMs"]


def test_list_summarizes_each_problem(auth_client: TestClient) -> None:
    auth_client.post("/progress/valid-parentheses")
    submission = {
        "problemSlug": SLUG,
        "lang": "py",
        "status": "ok",
        "passed": 2,
        "total": 2,
        "code": "pass",
        "durationMs": 5,
    }
    auth_client.post("/submissions", json=submission)
    auth_client.post("/submissions", json=submission | {"passed": 1})

    assert auth_client.get("/progress").json() == [
        {"problemSlug": SLUG, "solved": True, "attempts": 2},
        {"problemSlug": "valid-parentheses", "solved": False, "attempts": 0},
    ]


def test_progress_of_another_user_is_invisible(auth_client: TestClient, session: Session) -> None:
    other = User(github_id=202, github_login="outra-pessoa")
    session.add(other)
    session.commit()
    assert other.id is not None
    session.add(ProblemProgress(user_id=other.id, problem_slug=SLUG))
    session.commit()

    assert auth_client.get(f"/progress/{SLUG}").status_code == 404
    assert auth_client.get("/progress").json() == []


def test_import_creates_progress_from_local(auth_client: TestClient, session: Session) -> None:
    payload = {
        "problems": [
            {
                "problemSlug": SLUG,
                "startedAt": T0,
                "openedSteps": {"0": 1000, "1": 4000},
                "solutionOpenedAt": None,
                "solvedAt": 9000,
                "submissions": [
                    _local_submission(T0 + 5000, passed=1, status="ok"),
                    _local_submission(T0 + 9000),
                ],
            }
        ]
    }

    resp = auth_client.post("/progress/import", json=payload)

    assert resp.status_code == 200
    assert resp.json() == [{"problemSlug": SLUG, "solved": True, "attempts": 2}]
    body = auth_client.get(f"/progress/{SLUG}").json()
    assert datetime.fromisoformat(body["startedAt"]) == from_epoch_ms(T0)
    assert body["openedSteps"] == {"0": 1000, "1": 4000}
    assert body["solvedAtMs"] == 9000
    assert [s["passed"] for s in body["submissions"]] == [1, 3]


def test_import_merges_with_server_progress(auth_client: TestClient, session: Session) -> None:
    user = session.exec(select(User)).one()
    assert user.id is not None
    # No servidor: começou 10 s depois do local, abriu o passo 1 cedo e o 2, e viu a solução.
    server_start = from_epoch_ms(T0 + 10_000)
    session.add(
        ProblemProgress(
            user_id=user.id,
            problem_slug=SLUG,
            started_at=server_start,
            opened_steps={"1": 1000, "2": 2000},
            solution_opened_at=server_start + timedelta(seconds=30),
        )
    )
    session.add(
        Submission(
            user_id=user.id,
            problem_slug=SLUG,
            lang=Lang.PY,
            status=SubmissionStatus.OK,
            passed=0,
            total=3,
            code="x",
            duration_ms=1,
            created_at=from_epoch_ms(T0 + 20_000),
        )
    )
    session.commit()

    payload = {
        "problems": [
            {
                "problemSlug": SLUG,
                "startedAt": T0,
                # Passo 0 só no local; passo 1 aberto depois (T0+15 s) do que no servidor (T0+11 s).
                "openedSteps": {"0": 2000, "1": 15_000},
                "solutionOpenedAt": 60_000,
                "solvedAt": None,
                "submissions": [
                    _local_submission(T0 + 20_000),  # o mesmo instante da do servidor: não duplica
                    _local_submission(T0 + 25_000, passed=2),
                ],
            }
        ]
    }

    auth_client.post("/progress/import", json=payload)
    body = auth_client.get(f"/progress/{SLUG}").json()

    assert datetime.fromisoformat(body["startedAt"]) == from_epoch_ms(T0)
    assert body["openedSteps"] == {"0": 2000, "1": 11_000, "2": 12_000}
    assert body["solutionOpenedAtMs"] == 40_000  # o do servidor (T0+40 s) é mais cedo que T0+60 s
    assert body["solvedAtMs"] is None
    assert len(body["submissions"]) == 2


def test_import_over_progress_started_by_the_page(auth_client: TestClient) -> None:
    # A página do problema começou o progresso (POST /progress/{slug}) antes do import chegar.
    auth_client.post(f"/progress/{SLUG}")
    payload = {"problems": [{"problemSlug": SLUG, "startedAt": T0, "openedSteps": {"0": 1000}}]}

    resp = auth_client.post("/progress/import", json=payload)

    assert resp.status_code == 200
    body = auth_client.get(f"/progress/{SLUG}").json()
    assert datetime.fromisoformat(body["startedAt"]) == from_epoch_ms(T0)
    assert body["openedSteps"] == {"0": 1000}


def test_import_twice_does_not_duplicate(auth_client: TestClient, session: Session) -> None:
    payload = {
        "problems": [
            {
                "problemSlug": SLUG,
                "startedAt": T0,
                "openedSteps": {"0": 1000},
                "submissions": [_local_submission(T0 + 5000)],
            }
        ]
    }

    auth_client.post("/progress/import", json=payload)
    auth_client.post("/progress/import", json=payload)

    assert len(session.exec(select(ProblemProgress)).all()) == 1
    assert len(session.exec(select(Submission)).all()) == 1
    body = auth_client.get(f"/progress/{SLUG}").json()
    assert body["openedSteps"] == {"0": 1000}


def test_import_rounds_fractional_times(auth_client: TestClient) -> None:
    payload = {
        "problems": [
            {
                "problemSlug": SLUG,
                "startedAt": T0,
                "openedSteps": {"0": 1000.4},
                "solutionOpenedAt": 2000.6,
                "submissions": [_local_submission(T0 + 5000, durationMs=23.7)],
            }
        ]
    }

    assert auth_client.post("/progress/import", json=payload).status_code == 200
    body = auth_client.get(f"/progress/{SLUG}").json()
    assert body["openedSteps"] == {"0": 1000}
    assert body["solutionOpenedAtMs"] == 2001
    assert body["submissions"][0]["durationMs"] == 24


def test_import_rejects_invalid_payload(auth_client: TestClient) -> None:
    bad_slug = {"problems": [{"problemSlug": "../etc", "startedAt": T0}]}
    huge_code = {
        "problems": [
            {
                "problemSlug": SLUG,
                "startedAt": T0,
                "submissions": [_local_submission(T0, code="x" * 50_001)],
            }
        ]
    }

    assert auth_client.post("/progress/import", json=bad_slug).status_code == 422
    assert auth_client.post("/progress/import", json=huge_code).status_code == 422


def test_from_epoch_ms_is_exact() -> None:
    assert from_epoch_ms(1_734_567_890_123) == datetime(
        2024, 12, 19, 0, 24, 50, 123_000, tzinfo=UTC
    )
