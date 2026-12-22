"""O que o web manda para o tutor e o que recebe de volta (JSON e eventos SSE).

A API não conhece o conteúdo dos problemas (ADR 0011): o web manda o título, o enunciado e o
texto dos passos já abertos. Os limites de tamanho protegem o custo: tudo isso vira tokens.
"""

from datetime import datetime
from typing import Annotated

from pydantic import Field, StringConstraints

from app.db.models import Lang, TutorRole
from app.schemas import MAX_CODE_LENGTH, MAX_STEP_INDEX, CamelModel, ProblemSlug
from app.tutor.context import TutorContext

MAX_TITLE_LENGTH = 200
MAX_STATEMENT_LENGTH = 20_000
MAX_STEP_LENGTH = 10_000
MAX_TEST_SUMMARY_LENGTH = 5_000
MAX_MESSAGE_LENGTH = 2_000

Title = Annotated[str, StringConstraints(min_length=1, max_length=MAX_TITLE_LENGTH)]
Statement = Annotated[str, StringConstraints(min_length=1, max_length=MAX_STATEMENT_LENGTH)]
StepText = Annotated[str, StringConstraints(max_length=MAX_STEP_LENGTH)]
Code = Annotated[str, StringConstraints(max_length=MAX_CODE_LENGTH)]
TestSummary = Annotated[str, StringConstraints(max_length=MAX_TEST_SUMMARY_LENGTH)]
# `strip_whitespace` roda antes do `min_length`: uma pergunta só com espaços vira "" e dá 422.
Question = Annotated[
    str, StringConstraints(strip_whitespace=True, min_length=1, max_length=MAX_MESSAGE_LENGTH)
]


class TutorContextIn(CamelModel):
    """O momento do usuário no problema, como o web vê. Vira um `TutorContext`."""

    problem_slug: ProblemSlug
    title: Title
    statement: Statement
    # Só os passos já abertos, em ordem. O web é quem tem o texto deles.
    opened_steps: Annotated[list[StepText], Field(max_length=MAX_STEP_INDEX + 1)] = []
    lang: Lang
    code: Code
    test_summary: TestSummary | None = None

    def to_context(self) -> TutorContext:
        return TutorContext(
            problem_slug=self.problem_slug,
            title=self.title,
            statement=self.statement,
            opened_steps=list(self.opened_steps),
            lang=self.lang,
            code=self.code,
            test_summary=self.test_summary,
        )


class ChatIn(TutorContextIn):
    message: Question


class ReviewIn(TutorContextIn):
    pass


class ReviewOut(CamelModel):
    text: str
    stop_reason: str


class HistoryMessageOut(CamelModel):
    """Uma mensagem do chat, para a gaveta mostrar a conversa ao recarregar a página."""

    role: TutorRole
    content: str
    created_at: datetime


# Payloads dos eventos SSE de `POST /tutor/chat`, na ordem em que podem chegar:
# vários `delta`, e depois um `done` ou um `error`.


class DeltaEvent(CamelModel):
    """`event: delta`: mais um pedaço da resposta."""

    text: str


class DoneEvent(CamelModel):
    """`event: done`: a resposta terminou e foi gravada. `hints_used` já conta esta dica."""

    stop_reason: str
    hints_used: int


class ErrorEvent(CamelModel):
    """`event: error`: o provedor falhou no meio do stream. Nada foi gravado."""

    code: str
    message: str
