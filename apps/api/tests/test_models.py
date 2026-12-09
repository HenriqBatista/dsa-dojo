import pytest
from sqlalchemy import text
from sqlalchemy.exc import IntegrityError
from sqlmodel import Session, select

from app.db.models import (
    Lang,
    ProblemProgress,
    Submission,
    SubmissionStatus,
    TutorMessage,
    TutorRole,
    User,
)


def make_user(session: Session) -> User:
    user = User(github_id=12345678901, github_login="henrique", name="Henrique")
    session.add(user)
    session.commit()
    session.refresh(user)
    return user


def test_saves_and_reads_all_tables(session: Session) -> None:
    user = make_user(session)
    assert user.id is not None
    session.add(ProblemProgress(user_id=user.id, problem_slug="two-sum", opened_steps={"0": 1200}))
    session.add(
        Submission(
            user_id=user.id,
            problem_slug="two-sum",
            lang=Lang.PY,
            status=SubmissionStatus.COMPILE_ERROR,
            passed=0,
            total=5,
            opened_steps=1,
            code="def solve(): ...",
            duration_ms=42,
        )
    )
    session.add(
        TutorMessage(
            user_id=user.id, problem_slug="two-sum", role=TutorRole.USER, content="Por onde começo?"
        )
    )
    session.commit()

    progress = session.exec(select(ProblemProgress)).one()
    assert progress.opened_steps == {"0": 1200}
    assert progress.hints_used == 0
    assert progress.started_at.tzinfo is not None

    submission = session.exec(select(Submission)).one()
    assert submission.status is SubmissionStatus.COMPILE_ERROR
    assert session.exec(select(TutorMessage)).one().role is TutorRole.USER


def test_enum_is_stored_by_value(session: Session) -> None:
    user = make_user(session)
    assert user.id is not None
    session.add(
        Submission(
            user_id=user.id,
            problem_slug="two-sum",
            lang=Lang.TS,
            status=SubmissionStatus.COMPILE_ERROR,
            passed=0,
            total=1,
            code="",
            duration_ms=1,
        )
    )
    session.commit()

    row = session.execute(text("SELECT lang, status FROM submissions")).one()
    assert tuple(row) == ("ts", "compile-error")


def test_progress_is_unique_per_user_and_problem(session: Session) -> None:
    user = make_user(session)
    assert user.id is not None
    session.add(ProblemProgress(user_id=user.id, problem_slug="two-sum"))
    session.commit()

    session.add(ProblemProgress(user_id=user.id, problem_slug="two-sum"))
    with pytest.raises(IntegrityError):
        session.commit()


def test_deleting_user_cascades(session: Session) -> None:
    user = make_user(session)
    assert user.id is not None
    session.add(ProblemProgress(user_id=user.id, problem_slug="two-sum"))
    session.add(
        TutorMessage(user_id=user.id, problem_slug="two-sum", role=TutorRole.ASSISTANT, content="?")
    )
    session.commit()

    session.delete(user)
    session.commit()

    assert session.exec(select(ProblemProgress)).all() == []
    assert session.exec(select(TutorMessage)).all() == []


def test_data_is_isolated_between_tests(session: Session) -> None:
    assert session.exec(select(User)).all() == []
