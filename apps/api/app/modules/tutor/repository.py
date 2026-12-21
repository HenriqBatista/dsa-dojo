from datetime import datetime

from sqlalchemy import func
from sqlmodel import Session, col, select

from app.db.models import TutorKind, TutorMessage


def recent_chat_history(
    session: Session, user_id: int, problem_slug: str, limit: int
) -> list[TutorMessage]:
    """As `limit` mensagens mais recentes do chat do problema, da mais antiga para a mais nova.

    Busca em ordem decrescente (para o `LIMIT` pegar as últimas) e inverte no Python.
    """
    query = (
        select(TutorMessage)
        .where(
            TutorMessage.user_id == user_id,
            TutorMessage.problem_slug == problem_slug,
            TutorMessage.kind == TutorKind.CHAT,
        )
        .order_by(col(TutorMessage.created_at).desc(), col(TutorMessage.id).desc())
        .limit(limit)
    )
    return list(reversed(session.exec(query).all()))


def tokens_since(session: Session, user_id: int, since: datetime) -> tuple[int, datetime | None]:
    """Tokens (entrada + saída) gastos pelo usuário desde `since`, em todos os problemas, e o
    instante da mensagem mais antiga dessa janela (`None` se não houver nenhuma)."""
    query = select(
        func.coalesce(
            func.sum(
                func.coalesce(col(TutorMessage.input_tokens), 0)
                + func.coalesce(col(TutorMessage.output_tokens), 0)
            ),
            0,
        ),
        func.min(col(TutorMessage.created_at)),
    ).where(TutorMessage.user_id == user_id, col(TutorMessage.created_at) >= since)
    total, oldest = session.exec(query).one()
    return int(total), oldest


def add_messages(session: Session, *messages: TutorMessage) -> None:
    """Põe na sessão; quem chama faz o commit (junto com o progresso)."""
    session.add_all(messages)
