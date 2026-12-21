"""adiciona kind em tutor_messages e o índice do limite de uso

Revision ID: 0004
Revises: 0003
Create Date: 2026-12-21 18:00:00.000000

"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

# revision identifiers, used by Alembic.
revision: str = "0004"
down_revision: str | Sequence[str] | None = "0003"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    # O default só preenche as linhas que já existem (todas do chat); depois sai, como nas
    # migrations anteriores: quem grava é a aplicação, que sempre informa o `kind`.
    op.add_column(
        "tutor_messages",
        sa.Column(
            "kind",
            sa.Enum("chat", "review", name="tutorkind", native_enum=False, length=32),
            nullable=False,
            server_default="chat",
        ),
    )
    op.alter_column("tutor_messages", "kind", server_default=None)
    op.create_index(
        op.f("ix_tutor_messages_user_id_created_at"),
        "tutor_messages",
        ["user_id", "created_at"],
        unique=False,
    )


def downgrade() -> None:
    op.drop_index(op.f("ix_tutor_messages_user_id_created_at"), table_name="tutor_messages")
    op.drop_column("tutor_messages", "kind")
