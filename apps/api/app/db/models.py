"""Modelos SQLModel do banco. Toda mudança aqui precisa de uma migration do Alembic."""

from datetime import UTC, datetime
from enum import StrEnum
from typing import Any

from sqlalchemy import BigInteger, DateTime, Index, Text, UniqueConstraint
from sqlalchemy import Enum as SAEnum
from sqlalchemy.dialects.postgresql import JSONB
from sqlmodel import Field, SQLModel

# Nomes previsíveis para índices e constraints, para o Alembic conseguir alterá-los depois.
SQLModel.metadata.naming_convention = {
    "ix": "ix_%(table_name)s_%(column_0_N_name)s",
    "uq": "uq_%(table_name)s_%(column_0_N_name)s",
    "ck": "ck_%(table_name)s_%(constraint_name)s",
    "fk": "fk_%(table_name)s_%(column_0_name)s_%(referred_table_name)s",
    "pk": "pk_%(table_name)s",
}


def utcnow() -> datetime:
    return datetime.now(UTC)


def _timestamp(*, onupdate: bool = False) -> Any:
    """Coluna TIMESTAMPTZ preenchida com o horário atual em UTC."""
    kwargs = {"onupdate": utcnow} if onupdate else {}
    return Field(
        default_factory=utcnow,
        sa_type=DateTime(timezone=True),
        sa_column_kwargs=kwargs,
        nullable=False,
    )


def _str_enum(enum: type[StrEnum]) -> SAEnum:
    """Guarda o valor do enum ('compile-error') num VARCHAR, sem criar um tipo ENUM no Postgres."""
    return SAEnum(
        enum,
        native_enum=False,
        length=32,
        values_callable=lambda members: [m.value for m in members],
    )


class Lang(StrEnum):
    TS = "ts"
    PY = "py"


class SubmissionStatus(StrEnum):
    OK = "ok"
    TIMEOUT = "timeout"
    COMPILE_ERROR = "compile-error"


class TutorRole(StrEnum):
    USER = "user"
    ASSISTANT = "assistant"


class TutorKind(StrEnum):
    """De qual conversa a mensagem é: o chat de dicas ou uma revisão da solução."""

    CHAT = "chat"
    REVIEW = "review"


class User(SQLModel, table=True):
    """Pessoa logada pelo GitHub (ADR 0005)."""

    __tablename__ = "users"

    id: int | None = Field(default=None, primary_key=True)
    github_id: int = Field(sa_type=BigInteger, unique=True)
    github_login: str = Field(unique=True)
    name: str | None = None
    avatar_url: str | None = None
    created_at: datetime = _timestamp()
    updated_at: datetime = _timestamp(onupdate=True)


class ProblemProgress(SQLModel, table=True):
    """Progresso de um usuário num problema: ajuda usada e quando resolveu."""

    __tablename__ = "problem_progress"
    __table_args__ = (
        UniqueConstraint("user_id", "problem_slug"),
        Index(None, "user_id", "next_review_at"),
    )

    id: int | None = Field(default=None, primary_key=True)
    user_id: int = Field(foreign_key="users.id", ondelete="CASCADE")
    problem_slug: str
    started_at: datetime = _timestamp()
    # Índice do passo (como texto, porque é chave JSON) -> ms desde started_at.
    opened_steps: dict[str, int] = Field(default_factory=dict, sa_type=JSONB)
    solution_opened_at: datetime | None = Field(default=None, sa_type=DateTime(timezone=True))
    # A última abertura de cada passo (ms desde started_at) e da solução, contando as reaberturas na
    # revisão. Os campos acima guardam só a primeira.
    steps_last_opened: dict[str, int] = Field(default_factory=dict, sa_type=JSONB)
    solution_last_opened_at: datetime | None = Field(default=None, sa_type=DateTime(timezone=True))
    hints_used: int = 0
    solved_at: datetime | None = Field(default=None, sa_type=DateTime(timezone=True))
    # Quando o problema entra na fila de revisão. Nulo até ser resolvido.
    next_review_at: datetime | None = Field(default=None, sa_type=DateTime(timezone=True))
    updated_at: datetime = _timestamp(onupdate=True)


class Submission(SQLModel, table=True):
    """Um "Submeter": resultado dos testes e a ajuda usada até ali."""

    __tablename__ = "submissions"
    __table_args__ = (Index(None, "user_id", "problem_slug", "created_at"),)

    id: int | None = Field(default=None, primary_key=True)
    user_id: int = Field(foreign_key="users.id", ondelete="CASCADE")
    problem_slug: str
    lang: Lang = Field(sa_type=_str_enum(Lang))
    status: SubmissionStatus = Field(sa_type=_str_enum(SubmissionStatus))
    passed: int
    total: int
    opened_steps: int = 0
    solution_opened: bool = False
    code: str = Field(sa_type=Text)
    duration_ms: int
    created_at: datetime = _timestamp()


class TutorMessage(SQLModel, table=True):
    """Mensagem da conversa com o tutor num problema. Os tokens alimentam o limite de uso."""

    __tablename__ = "tutor_messages"
    __table_args__ = (
        Index(None, "user_id", "problem_slug", "created_at"),
        # O limite de uso soma os tokens do usuário em todos os problemas.
        Index(None, "user_id", "created_at"),
    )

    id: int | None = Field(default=None, primary_key=True)
    user_id: int = Field(foreign_key="users.id", ondelete="CASCADE")
    problem_slug: str
    role: TutorRole = Field(sa_type=_str_enum(TutorRole))
    # O histórico do chat ignora as revisões, mas as duas contam no limite de uso.
    kind: TutorKind = Field(default=TutorKind.CHAT, sa_type=_str_enum(TutorKind))
    content: str = Field(sa_type=Text)
    step_index: int | None = None
    input_tokens: int | None = None
    output_tokens: int | None = None
    created_at: datetime = _timestamp()
