from datetime import datetime

from app.schemas import CamelModel

MAX_UPCOMING = 10
"""Quantas próximas revisões a fila mostra além das vencidas."""


class ReviewItemOut(CamelModel):
    problem_slug: str
    due_at: datetime


class ReviewHelpOut(CamelModel):
    """A revisão vencida de um problema e a ajuda aberta desde o vencimento.

    Durante a revisão, a tela mostra fechado o que só foi aberto antes do vencimento.
    """

    due_at: datetime
    opened_steps: dict[str, int]
    """Passos abertos desde o vencimento: ms desde `startedAt` da última abertura."""
    solution_opened_at_ms: int | None


class ReviewQueueOut(CamelModel):
    """Fila de revisão: as vencidas (da mais antiga) e as próximas (da mais perto)."""

    due: list[ReviewItemOut]
    upcoming: list[ReviewItemOut]
