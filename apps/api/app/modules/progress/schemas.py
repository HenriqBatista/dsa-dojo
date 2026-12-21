from datetime import datetime
from typing import Annotated

from pydantic import Field, StringConstraints

from app.db.models import Lang, SubmissionStatus
from app.modules.review.schemas import ReviewHelpOut
from app.modules.submissions.schemas import Code, NonNegative, SubmissionOut
from app.schemas import CamelModel, Milliseconds, ProblemSlug

# Chave JSON de `openedSteps`: o índice do passo como texto ("0".."99").
StepKey = Annotated[str, StringConstraints(pattern=r"^\d{1,2}$")]
# Epoch em ms, como o `Date.now()` do navegador (até o ano 3000).
EpochMs = Annotated[int, Field(ge=0, le=32_503_680_000_000)]

MAX_SUBMISSIONS = 30
"""Quantas submissões vêm junto do progresso (as mais recentes): o mesmo limite do local."""


class ProgressOut(CamelModel):
    """Progresso de um problema. Os tempos são ms desde `startedAt`, como no progresso local."""

    problem_slug: str
    started_at: datetime
    opened_steps: dict[str, int]
    solution_opened_at_ms: int | None
    solved_at_ms: int | None
    hints_used: int
    submissions: list[SubmissionOut]
    """As últimas `MAX_SUBMISSIONS`, em ordem de envio."""
    review: ReviewHelpOut | None
    """A revisão vencida, se houver: aí os passos e a solução se abrem de novo."""


class ProgressSummaryOut(CamelModel):
    """Resumo para a lista de problemas da página inicial."""

    problem_slug: str
    solved: bool
    attempts: int


class ImportedSubmission(CamelModel):
    """Submissão no formato do localStorage. O `at` (relativo) é ignorado: vale o `submittedAt`."""

    submitted_at: EpochMs
    lang: Lang
    status: SubmissionStatus
    passed: NonNegative
    total: NonNegative
    opened_steps: NonNegative
    solution_opened: bool
    code: Code
    duration_ms: Milliseconds


class ImportedProgress(CamelModel):
    """Progresso de um problema no formato do localStorage (tempos relativos a `startedAt`)."""

    problem_slug: ProblemSlug
    started_at: EpochMs
    opened_steps: dict[StepKey, Milliseconds] = Field(default_factory=dict)
    solution_opened_at: Milliseconds | None = None
    solved_at: Milliseconds | None = None
    submissions: list[ImportedSubmission] = Field(default_factory=list, max_length=100)


class ProgressImportIn(CamelModel):
    problems: list[ImportedProgress] = Field(max_length=500)
