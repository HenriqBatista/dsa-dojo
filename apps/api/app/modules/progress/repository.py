from datetime import datetime

from sqlalchemy import and_, func
from sqlalchemy.dialects.postgresql import insert
from sqlmodel import Session, col, select

from app.db.models import ProblemProgress, Submission, utcnow


def get_progress(session: Session, user_id: int, problem_slug: str) -> ProblemProgress | None:
    query = select(ProblemProgress).where(
        ProblemProgress.user_id == user_id, ProblemProgress.problem_slug == problem_slug
    )
    return session.exec(query).first()


def get_or_create_progress(
    session: Session, user_id: int, problem_slug: str, started_at: datetime | None = None
) -> tuple[ProblemProgress, bool]:
    """Devolve o progresso travado (`SELECT ... FOR UPDATE`) e se ele foi criado agora.

    Usa `INSERT ... ON CONFLICT DO NOTHING` para que duas abas começando o mesmo problema ao mesmo
    tempo não estourem a constraint única: uma cria e a outra só lê. A linha fica travada até o
    commit de quem chama, para que dois pedidos não leiam e regravem o `opened_steps` juntos.
    Não faz commit: quem chama faz, sempre (é o commit que solta a trava).
    """
    now = utcnow()
    statement = (
        insert(ProblemProgress)
        .values(
            user_id=user_id,
            problem_slug=problem_slug,
            started_at=started_at or now,
            opened_steps={},
            hints_used=0,
            updated_at=now,
        )
        .on_conflict_do_nothing()
        .returning(col(ProblemProgress.id))
    )
    created = session.execute(statement).scalar_one_or_none() is not None
    query = (
        select(ProblemProgress)
        .where(ProblemProgress.user_id == user_id, ProblemProgress.problem_slug == problem_slug)
        .with_for_update()
        # Se a sessão já tinha a linha em memória, recarrega o que acabou de ler travado.
        .execution_options(populate_existing=True)
    )
    progress = session.exec(query).one()
    return progress, created


def save(session: Session, progress: ProblemProgress) -> None:
    """Põe na sessão; quem chama faz o commit."""
    session.add(progress)


def list_summaries(session: Session, user_id: int) -> list[tuple[str, bool, int]]:
    """(slug, resolvido, quantidade de submissões) de cada problema começado, em ordem de slug."""
    query = (
        select(
            ProblemProgress.problem_slug,
            col(ProblemProgress.solved_at).is_not(None),
            func.count(col(Submission.id)),
        )
        .outerjoin(
            Submission,
            and_(
                col(Submission.user_id) == col(ProblemProgress.user_id),
                col(Submission.problem_slug) == col(ProblemProgress.problem_slug),
            ),
        )
        .where(ProblemProgress.user_id == user_id)
        .group_by(col(ProblemProgress.id))
        .order_by(ProblemProgress.problem_slug)
    )
    return [(slug, bool(solved), int(count)) for slug, solved, count in session.exec(query).all()]
