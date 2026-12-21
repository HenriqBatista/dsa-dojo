from datetime import datetime

from sqlmodel import Session, col, select

from app.db.models import Submission


def list_recent(session: Session, user_id: int, problem_slug: str, limit: int) -> list[Submission]:
    """As `limit` submissões mais recentes do problema, da mais nova para a mais antiga."""
    query = (
        select(Submission)
        .where(Submission.user_id == user_id, Submission.problem_slug == problem_slug)
        .order_by(col(Submission.created_at).desc(), col(Submission.id).desc())
        .limit(limit)
    )
    return list(session.exec(query).all())


def created_times(session: Session, user_id: int, problem_slug: str) -> set[datetime]:
    """Os `created_at` das submissões do problema, para não importar a mesma duas vezes."""
    query = select(Submission.created_at).where(
        Submission.user_id == user_id, Submission.problem_slug == problem_slug
    )
    return set(session.exec(query).all())


def add(session: Session, submission: Submission) -> None:
    """Põe na sessão; quem chama faz o commit (junto com o progresso)."""
    session.add(submission)
