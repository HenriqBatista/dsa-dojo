"""Regras do progresso: abrir passos e a solução, montar a resposta e mesclar o progresso local."""

from datetime import UTC, datetime, timedelta

from sqlmodel import Session

from app.db.models import ProblemProgress, Submission, utcnow
from app.errors import DomainError
from app.modules.progress import repository
from app.modules.progress.schemas import (
    MAX_SUBMISSIONS,
    ImportedProgress,
    ProgressImportIn,
    ProgressOut,
    ProgressSummaryOut,
)
from app.modules.review import service as review_service
from app.modules.submissions import repository as submissions_repository
from app.modules.submissions.schemas import SubmissionOut

_EPOCH = datetime(1970, 1, 1, tzinfo=UTC)
_MS = timedelta(milliseconds=1)


def from_epoch_ms(ms: int) -> datetime:
    """Epoch em ms (do navegador) para datetime UTC, sem erro de ponto flutuante."""
    return _EPOCH + ms * _MS


def ms_between(start: datetime, end: datetime) -> int:
    """Milissegundos de `start` até `end`, nunca negativo."""
    return max(0, (end - start) // _MS)


def _earliest(a: datetime | None, b: datetime | None) -> datetime | None:
    if a is None or b is None:
        return a or b
    return min(a, b)


def to_out(session: Session, progress: ProblemProgress) -> ProgressOut:
    """Monta a resposta: tempos relativos ao início e as últimas submissões em ordem de envio."""
    recent = submissions_repository.list_recent(
        session, progress.user_id, progress.problem_slug, MAX_SUBMISSIONS
    )
    start = progress.started_at
    return ProgressOut(
        problem_slug=progress.problem_slug,
        started_at=start,
        opened_steps=dict(progress.opened_steps),
        solution_opened_at_ms=(
            ms_between(start, progress.solution_opened_at) if progress.solution_opened_at else None
        ),
        solved_at_ms=ms_between(start, progress.solved_at) if progress.solved_at else None,
        hints_used=progress.hints_used,
        submissions=[SubmissionOut.model_validate(s) for s in reversed(recent)],
        review=review_service.review_help(progress, utcnow()),
    )


def get_progress(session: Session, user_id: int, problem_slug: str) -> ProgressOut:
    progress = repository.get_progress(session, user_id, problem_slug)
    if progress is None:
        raise DomainError("PROGRESS_NOT_FOUND", "Este problema ainda não foi começado.", 404)
    return to_out(session, progress)


def start(session: Session, user_id: int, problem_slug: str) -> tuple[ProgressOut, bool]:
    """Começa o problema (o relógio parte daqui). Se já foi começado, só devolve o progresso."""
    progress, created = repository.get_or_create_progress(session, user_id, problem_slug)
    session.commit()
    return to_out(session, progress), created


def open_step(session: Session, user_id: int, problem_slug: str, index: int) -> ProgressOut:
    """Grava quando o passo foi aberto. Abrir de novo (na revisão) não muda o primeiro instante,
    só a última abertura."""
    progress, _ = repository.get_or_create_progress(session, user_id, problem_slug)
    key = str(index)
    elapsed = ms_between(progress.started_at, utcnow())
    # Dicts novos: o SQLAlchemy não percebe mudança dentro do JSONB.
    if key not in progress.opened_steps:
        progress.opened_steps = {**progress.opened_steps, key: elapsed}
    progress.steps_last_opened = {**progress.steps_last_opened, key: elapsed}
    repository.save(session, progress)
    session.commit()
    return to_out(session, progress)


def open_solution(session: Session, user_id: int, problem_slug: str) -> ProgressOut:
    """Marca a solução como vista. Guarda a primeira vez e a última (reabrir na revisão)."""
    progress, _ = repository.get_or_create_progress(session, user_id, problem_slug)
    now = utcnow()
    if progress.solution_opened_at is None:
        progress.solution_opened_at = now
    progress.solution_last_opened_at = now
    repository.save(session, progress)
    session.commit()
    return to_out(session, progress)


def list_summaries(session: Session, user_id: int) -> list[ProgressSummaryOut]:
    return [
        ProgressSummaryOut(problem_slug=slug, solved=solved, attempts=attempts)
        for slug, solved, attempts in repository.list_summaries(session, user_id)
    ]


def _merge(session: Session, user_id: int, local: ImportedProgress) -> None:
    """Mescla um problema do localStorage com o que o servidor já tem, sem perder nada.

    Tudo é comparado em instantes absolutos: o início mais antigo vence, cada passo fica com o
    primeiro instante em que foi aberto (em qualquer lugar) e é recalculado contra o novo início;
    solução e "resolvido" ficam com o mais cedo.
    """
    local_start = from_epoch_ms(local.started_at)
    # Travado até o commit do import: a página do problema pode estar criando ou mudando a mesma
    # linha agora (ON CONFLICT evita o erro de constraint única).
    progress, _ = repository.get_or_create_progress(
        session, user_id, local.problem_slug, started_at=local_start
    )

    steps = {key: progress.started_at + ms * _MS for key, ms in progress.opened_steps.items()}
    for raw_key, ms in local.opened_steps.items():
        key = str(int(raw_key))  # "05" e "5" são o mesmo passo
        local_at = local_start + ms * _MS
        server_at = steps.get(key)
        steps[key] = local_at if server_at is None else min(server_at, local_at)

    new_start = min(progress.started_at, local_start)
    # As reaberturas só existem no servidor: o mesmo instante, contado do novo início.
    last_opened = {
        key: progress.started_at + ms * _MS for key, ms in progress.steps_last_opened.items()
    }
    progress.started_at = new_start
    progress.opened_steps = {key: ms_between(new_start, at) for key, at in steps.items()}
    progress.steps_last_opened = {key: ms_between(new_start, at) for key, at in last_opened.items()}
    if local.solution_opened_at is not None:
        local_solution = local_start + local.solution_opened_at * _MS
        progress.solution_opened_at = _earliest(progress.solution_opened_at, local_solution)
    previous_solved_at = progress.solved_at
    if local.solved_at is not None:
        progress.solved_at = _earliest(progress.solved_at, local_start + local.solved_at * _MS)
    # Resolvido sem login: entra na fila de revisão (ou é reagendado) a partir de quando foi
    # resolvido.
    review_service.schedule_from_solved_at(progress, previous_solved_at)
    repository.save(session, progress)

    # A mesma submissão (mesmo instante de envio) não entra duas vezes: o import é idempotente.
    known = submissions_repository.created_times(session, user_id, local.problem_slug)
    for item in local.submissions:
        created_at = from_epoch_ms(item.submitted_at)
        if created_at in known:
            continue
        known.add(created_at)
        submissions_repository.add(
            session,
            Submission(
                user_id=user_id,
                problem_slug=local.problem_slug,
                lang=item.lang,
                status=item.status,
                passed=item.passed,
                total=item.total,
                opened_steps=item.opened_steps,
                solution_opened=item.solution_opened,
                code=item.code,
                duration_ms=item.duration_ms,
                created_at=created_at,
            ),
        )


def import_local(
    session: Session, user_id: int, data: ProgressImportIn
) -> list[ProgressSummaryOut]:
    """Importa o progresso do localStorage (primeiro login), tudo numa transação."""
    for local in data.problems:
        _merge(session, user_id, local)
        # Sem isso, um slug repetido no mesmo import não enxergaria o progresso recém-criado.
        session.flush()
    session.commit()
    return list_summaries(session, user_id)
