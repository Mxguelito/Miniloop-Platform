"""add subscription auto renewal flag

Revision ID: d0080459c0bf
Revises: 1a473133c219
Create Date: 2026-12-13 14:23:00.081064

"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "d0080459c0bf"

down_revision: Union[str, Sequence[str], None] = (
    "1a473133c219"
)

branch_labels: Union[str, Sequence[str], None] = None

depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:

    op.add_column(
        "suscripciones",
        sa.Column(
            "renovacion_automatica",
            sa.Boolean(),
            server_default=sa.text("true"),
            nullable=False,
        ),
    )

    op.execute(
        """
        UPDATE suscripciones
        SET renovacion_automatica = FALSE
        WHERE estado = 'CANCELADA'
        """
    )


def downgrade() -> None:

    op.drop_column(
        "suscripciones",
        "renovacion_automatica",
    )