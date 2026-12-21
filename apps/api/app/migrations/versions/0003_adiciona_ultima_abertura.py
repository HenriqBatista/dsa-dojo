"""adiciona steps_last_opened e solution_last_opened_at

Revision ID: 0003
Revises: 0002
Create Date: 2026-12-21 16:00:00.000000

"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision: str = "0003"
down_revision: str | Sequence[str] | None = "0002"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    # O default só preenche as linhas que já existem; depois sai, como no `opened_steps`.
    op.add_column(
        "problem_progress",
        sa.Column(
            "steps_last_opened",
            postgresql.JSONB(astext_type=sa.Text()),
            nullable=False,
            server_default=sa.text("'{}'::jsonb"),
        ),
    )
    op.alter_column("problem_progress", "steps_last_opened", server_default=None)
    op.add_column(
        "problem_progress",
        sa.Column("solution_last_opened_at", sa.DateTime(timezone=True), nullable=True),
    )


def downgrade() -> None:
    op.drop_column("problem_progress", "solution_last_opened_at")
    op.drop_column("problem_progress", "steps_last_opened")
