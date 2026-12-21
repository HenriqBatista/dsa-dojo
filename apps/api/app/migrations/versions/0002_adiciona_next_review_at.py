"""adiciona next_review_at

Revision ID: 0002
Revises: 0001
Create Date: 2026-12-21 13:37:13.781718

"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

# revision identifiers, used by Alembic.
revision: str = "0002"
down_revision: str | Sequence[str] | None = "0001"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.add_column(
        "problem_progress", sa.Column("next_review_at", sa.DateTime(timezone=True), nullable=True)
    )
    op.create_index(
        op.f("ix_problem_progress_user_id_next_review_at"),
        "problem_progress",
        ["user_id", "next_review_at"],
        unique=False,
    )
    # Agenda o que já foi resolvido: 3 dias se houve alguma ajuda, 7 se não houve. Mais simples que
    # a regra do serviço (que só conta a ajuda usada antes de resolver), o que basta para os dados
    # que existem hoje.
    op.execute(
        """
        UPDATE problem_progress
        SET next_review_at = solved_at + CASE
            WHEN opened_steps <> '{}'::jsonb OR solution_opened_at IS NOT NULL OR hints_used > 0
            THEN INTERVAL '3 days'
            ELSE INTERVAL '7 days'
        END
        WHERE solved_at IS NOT NULL
        """
    )


def downgrade() -> None:
    op.drop_index(op.f("ix_problem_progress_user_id_next_review_at"), table_name="problem_progress")
    op.drop_column("problem_progress", "next_review_at")
