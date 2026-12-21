"""Regras do Submeter: a ajuda usada vem do progresso, o primeiro envio todo verde resolve e
todo envio verde pode agendar a próxima revisão."""

from sqlmodel import Session

from app.db.models import Submission, SubmissionStatus, utcnow
from app.modules.progress import repository as progress_repository
from app.modules.progress import service as progress_service
from app.modules.progress.schemas import ProgressOut
from app.modules.review import service as review_service
from app.modules.submissions import repository
from app.modules.submissions.schemas import SubmissionIn, SubmissionOut


def is_solving(data: SubmissionIn) -> bool:
    """O problema fica resolvido quando o envio roda sem erro e passa em todos os casos."""
    return data.status == SubmissionStatus.OK and data.total > 0 and data.passed == data.total


def create(session: Session, user_id: int, data: SubmissionIn) -> ProgressOut:
    """Grava a submissão e devolve o progresso já atualizado (com ela no histórico)."""
    progress, _ = progress_repository.get_or_create_progress(session, user_id, data.problem_slug)
    now = utcnow()
    repository.add(
        session,
        Submission(
            user_id=user_id,
            problem_slug=data.problem_slug,
            lang=data.lang,
            status=data.status,
            passed=data.passed,
            total=data.total,
            # O servidor é quem sabe quanta ajuda foi usada até aqui; o navegador não informa.
            opened_steps=len(progress.opened_steps),
            solution_opened=progress.solution_opened_at is not None,
            code=data.code,
            duration_ms=data.duration_ms,
            created_at=now,
        ),
    )
    if is_solving(data):
        # Antes de gravar o `solved_at`: é ele que diz se é a primeira resolução ou uma revisão.
        review_service.schedule_after_solve(progress, now)
        if progress.solved_at is None:
            progress.solved_at = now
        progress_repository.save(session, progress)
    session.commit()
    return progress_service.to_out(session, progress)


def list_recent(
    session: Session, user_id: int, problem_slug: str, limit: int
) -> list[SubmissionOut]:
    """Histórico do problema, da mais nova para a mais antiga."""
    submissions = repository.list_recent(session, user_id, problem_slug, limit)
    return [SubmissionOut.model_validate(s) for s in submissions]
