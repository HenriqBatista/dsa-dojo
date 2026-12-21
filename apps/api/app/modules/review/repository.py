from sqlmodel import Session, col, select

from app.db.models import ProblemProgress


def list_scheduled(session: Session, user_id: int) -> list[ProblemProgress]:
    """Os problemas do usuário com revisão agendada, da data mais antiga para a mais nova."""
    query = (
        select(ProblemProgress)
        .where(
            ProblemProgress.user_id == user_id,
            col(ProblemProgress.next_review_at).is_not(None),
        )
        .order_by(col(ProblemProgress.next_review_at), col(ProblemProgress.problem_slug))
    )
    return list(session.exec(query).all())
