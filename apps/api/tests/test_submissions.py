from fastapi.testclient import TestClient
from sqlmodel import Session, select

from app.db.models import Lang, Submission, SubmissionStatus, User

SLUG = "two-sum"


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


def test_requires_login(client: TestClient) -> None:
    assert client.post("/submissions", json=_submission()).status_code == 401
    assert client.get(f"/submissions?problemSlug={SLUG}").status_code == 401


def test_first_submission_starts_progress_and_records_help_used(
    auth_client: TestClient,
) -> None:
    auth_client.post(f"/progress/{SLUG}/steps/0")
    auth_client.post(f"/progress/{SLUG}/steps/1")
    auth_client.post(f"/progress/{SLUG}/solution")

    resp = auth_client.post("/submissions", json=_submission(passed=1))

    assert resp.status_code == 201
    body = resp.json()
    assert body["problemSlug"] == SLUG
    assert body["solvedAtMs"] is None
    [submission] = body["submissions"]
    assert submission["openedSteps"] == 2
    assert submission["solutionOpened"] is True
    assert submission["passed"] == 1
    assert submission["lang"] == "ts"


def test_solved_on_first_all_green_submission_only(auth_client: TestClient) -> None:
    auth_client.post("/submissions", json=_submission(passed=2))
    solved = auth_client.post("/submissions", json=_submission()).json()
    later = auth_client.post("/submissions", json=_submission()).json()

    assert solved["solvedAtMs"] is not None
    assert later["solvedAtMs"] == solved["solvedAtMs"]
    assert [s["passed"] for s in later["submissions"]] == [2, 3, 3]


def test_not_solved_on_timeout_or_empty_tests(auth_client: TestClient) -> None:
    auth_client.post("/submissions", json=_submission(status="timeout"))
    body = auth_client.post("/submissions", json=_submission(passed=0, total=0)).json()

    assert body["solvedAtMs"] is None


def test_progress_embeds_only_last_30_in_send_order(auth_client: TestClient) -> None:
    for passed in range(32):
        auth_client.post("/submissions", json=_submission(passed=passed, total=40))

    submissions = auth_client.get(f"/progress/{SLUG}").json()["submissions"]

    assert [s["passed"] for s in submissions] == list(range(2, 32))


def test_list_is_newest_first_and_respects_limit(auth_client: TestClient) -> None:
    for passed in range(3):
        auth_client.post("/submissions", json=_submission(passed=passed))

    resp = auth_client.get(f"/submissions?problemSlug={SLUG}&limit=2")

    assert resp.status_code == 200
    assert [s["passed"] for s in resp.json()] == [2, 1]


def test_rounds_fractional_duration(auth_client: TestClient) -> None:
    # O runner mede com `performance.now()`, que devolve fração de ms.
    resp = auth_client.post("/submissions", json=_submission(durationMs=14.6))

    assert resp.status_code == 201
    assert resp.json()["submissions"][-1]["durationMs"] == 15


def test_rejects_invalid_payload(auth_client: TestClient) -> None:
    assert auth_client.post("/submissions", json=_submission(passed=4)).status_code == 422
    assert auth_client.post("/submissions", json=_submission(lang="js")).status_code == 422
    assert auth_client.post("/submissions", json=_submission(code="x" * 50_001)).status_code == 422
    assert auth_client.post("/submissions", json=_submission(problemSlug="A B")).status_code == 422
    assert auth_client.post("/submissions", json=_submission(durationMs=-1)).status_code == 422


def test_submissions_of_another_user_are_invisible(
    auth_client: TestClient, session: Session
) -> None:
    other = User(github_id=202, github_login="outra-pessoa")
    session.add(other)
    session.commit()
    assert other.id is not None
    session.add(
        Submission(
            user_id=other.id,
            problem_slug=SLUG,
            lang=Lang.PY,
            status=SubmissionStatus.OK,
            passed=1,
            total=1,
            code="x",
            duration_ms=1,
        )
    )
    session.commit()

    assert auth_client.get(f"/submissions?problemSlug={SLUG}").json() == []
    body = auth_client.post("/submissions", json=_submission()).json()
    assert len(body["submissions"]) == 1
    assert len(session.exec(select(Submission)).all()) == 2
