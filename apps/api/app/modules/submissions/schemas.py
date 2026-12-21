from datetime import datetime
from typing import Annotated, Self

from pydantic import Field, StringConstraints, model_validator

from app.db.models import Lang, SubmissionStatus
from app.schemas import MAX_CODE_LENGTH, CamelModel, Milliseconds, ProblemSlug

Code = Annotated[str, StringConstraints(max_length=MAX_CODE_LENGTH)]
NonNegative = Annotated[int, Field(ge=0)]


class SubmissionIn(CamelModel):
    """Resultado de um Submeter. A ajuda usada até ali vem do progresso, não do navegador."""

    problem_slug: ProblemSlug
    lang: Lang
    status: SubmissionStatus
    passed: NonNegative
    total: NonNegative
    code: Code
    duration_ms: Milliseconds

    @model_validator(mode="after")
    def _passed_within_total(self) -> Self:
        if self.passed > self.total:
            raise ValueError("passed não pode ser maior que total.")
        return self


class SubmissionOut(CamelModel):
    id: int
    problem_slug: str
    lang: Lang
    status: SubmissionStatus
    passed: int
    total: int
    opened_steps: int
    solution_opened: bool
    code: str
    duration_ms: int
    created_at: datetime
