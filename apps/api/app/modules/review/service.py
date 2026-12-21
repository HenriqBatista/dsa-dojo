"""Repetição espaçada: quem resolveu com ajuda revê em 3 dias, quem resolveu sem ajuda revê em 7."""

from datetime import datetime, timedelta

from sqlmodel import Session

from app.db.models import ProblemProgress
from app.modules.review import repository
from app.modules.review.schemas import MAX_UPCOMING, ReviewHelpOut, ReviewItemOut, ReviewQueueOut

REVIEW_WITH_HELP = timedelta(days=3)
REVIEW_WITHOUT_HELP = timedelta(days=7)

_MS = timedelta(milliseconds=1)


def _last_step_openings(progress: ProblemProgress) -> dict[str, datetime]:
    """A última abertura de cada passo. Sem reabertura registrada, vale a primeira."""
    return {
        key: progress.started_at + max(ms, progress.steps_last_opened.get(key, ms)) * _MS
        for key, ms in progress.opened_steps.items()
    }


def _last_solution_opening(progress: ProblemProgress) -> datetime | None:
    first, last = progress.solution_opened_at, progress.solution_last_opened_at
    if first is None or last is None:
        return first or last
    return max(first, last)


def used_help(progress: ProblemProgress, since: datetime | None, until: datetime) -> bool:
    """Se algum passo ou a solução foi aberto em `[since, until]` (sem `since`: desde o início).

    Na primeira resolução (`since` é `None`) vale a primeira abertura de cada um, e as dicas do
    tutor também contam. Nas revisões vale a última abertura (reabrir conta como ajuda), e as dicas
    ficam de fora: `hints_used` é só um total, sem a data de cada dica, então não dá para saber se
    foram pedidas depois do vencimento.
    """

    def within(at: datetime | None) -> bool:
        return at is not None and (since is None or at >= since) and at <= until

    if since is None:
        steps = [progress.started_at + ms * _MS for ms in progress.opened_steps.values()]
        solution = progress.solution_opened_at
    else:
        steps = list(_last_step_openings(progress).values())
        solution = _last_solution_opening(progress)
    if any(within(at) for at in steps) or within(solution):
        return True
    return since is None and progress.hints_used > 0


def review_help(progress: ProblemProgress, now: datetime) -> ReviewHelpOut | None:
    """A revisão vencida e o que foi aberto desde o vencimento, ou `None` fora de revisão."""
    due = progress.next_review_at
    if progress.solved_at is None or due is None or due > now:
        return None

    def ms_since_start(at: datetime) -> int:
        return max(0, (at - progress.started_at) // _MS)

    solution = _last_solution_opening(progress)
    return ReviewHelpOut(
        due_at=due,
        opened_steps={
            key: ms_since_start(at)
            for key, at in _last_step_openings(progress).items()
            if at >= due
        },
        solution_opened_at_ms=(
            ms_since_start(solution) if solution is not None and solution >= due else None
        ),
    )


def review_interval(with_help: bool) -> timedelta:
    return REVIEW_WITH_HELP if with_help else REVIEW_WITHOUT_HELP


def schedule_after_solve(progress: ProblemProgress, now: datetime) -> None:
    """Agenda a revisão depois de um Submeter todo verde. Não salva: quem chama salva.

    - Primeira resolução: conta toda a ajuda usada até agora.
    - Revisão vencida: conta só a ajuda usada depois do vencimento (passo aberto antes continua
      aberto e não pesa de novo).
    - Revisão ainda não vencida: nada muda.
    """
    if progress.solved_at is None:
        progress.next_review_at = now + review_interval(used_help(progress, None, now))
    elif progress.next_review_at is not None and progress.next_review_at <= now:
        due = progress.next_review_at
        progress.next_review_at = now + review_interval(used_help(progress, due, now))


def schedule_from_solved_at(
    progress: ProblemProgress, previous_solved_at: datetime | None = None
) -> None:
    """Agenda um problema já resolvido (o import do progresso local). Não salva: quem chama salva.

    Sem revisão, agenda a partir do `solved_at`. Se o import trouxe o `solved_at` para antes de
    `previous_solved_at` e a revisão ainda é a da primeira resolução (nenhuma revisão foi feita),
    ela é recalculada a partir do novo `solved_at`.
    """
    if _is_first_review(progress, previous_solved_at):
        assert previous_solved_at is not None and progress.solved_at is not None
        if progress.solved_at < previous_solved_at:
            progress.next_review_at = None
    if progress.solved_at is not None and progress.next_review_at is None:
        with_help = used_help(progress, None, progress.solved_at)
        progress.next_review_at = progress.solved_at + review_interval(with_help)


def _is_first_review(progress: ProblemProgress, solved_at: datetime | None) -> bool:
    """Se a revisão agendada é a da primeira resolução em `solved_at`.

    A primeira resolução agenda exatamente `solved_at` + intervalo. Uma revisão feita reagenda a
    partir do envio verde, que é sempre depois do vencimento, então nunca cai nesses valores.
    """
    if solved_at is None or progress.next_review_at is None:
        return False
    return progress.next_review_at - solved_at in (REVIEW_WITH_HELP, REVIEW_WITHOUT_HELP)


def get_queue(session: Session, user_id: int, now: datetime) -> ReviewQueueOut:
    due: list[ReviewItemOut] = []
    upcoming: list[ReviewItemOut] = []
    for progress in repository.list_scheduled(session, user_id):
        assert progress.next_review_at is not None
        item = ReviewItemOut(problem_slug=progress.problem_slug, due_at=progress.next_review_at)
        if progress.next_review_at <= now:
            due.append(item)
        elif len(upcoming) < MAX_UPCOMING:
            upcoming.append(item)
    return ReviewQueueOut(due=due, upcoming=upcoming)
