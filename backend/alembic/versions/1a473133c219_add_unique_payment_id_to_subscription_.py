
"""add unique payment id to subscription charges

Revision ID: 1a473133c219
Revises: 3dc63a9b3aa3
Create Date: 2026-12-10 22:09:48.806058

"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "1a473133c219"
down_revision: Union[str, Sequence[str], None] = "3dc63a9b3aa3"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:

    op.add_column(
        "cobros_suscripciones",
        sa.Column(
            "mercado_pago_pago_id",
            sa.String(length=150),
            nullable=False,
        ),
    )

    op.create_unique_constraint(
        "uq_cobros_suscripciones_mercado_pago_pago_id",
        "cobros_suscripciones",
        ["mercado_pago_pago_id"],
    )


def downgrade() -> None:

    op.drop_constraint(
        "uq_cobros_suscripciones_mercado_pago_pago_id",
        "cobros_suscripciones",
        type_="unique",
    )

    op.drop_column(
        "cobros_suscripciones",
        "mercado_pago_pago_id",
    )
