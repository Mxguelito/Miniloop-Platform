"""add mercado pago subscription fields

Revision ID: acb717b5d08d
Revises: 34ff364733df
Create Date: 2026-12-10 17:58:02.513993

"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "acb717b5d08d"
down_revision: Union[str, Sequence[str], None] = "34ff364733df"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None



def upgrade() -> None:
    op.add_column(
        "suscripciones",
        sa.Column(
            "mercado_pago_id",
            sa.String(length=150),
            nullable=True,
        ),
    )

    op.add_column(
        "suscripciones",
        sa.Column(
            "url_checkout",
            sa.String(length=2048),
            nullable=True,
        ),
    )

    op.create_unique_constraint(
        "uq_suscripciones_mercado_pago_id",
        "suscripciones",
        ["mercado_pago_id"],
    )



def downgrade() -> None:
    op.drop_constraint(
        "uq_suscripciones_mercado_pago_id",
        "suscripciones",
        type_="unique",
    )

    op.drop_column("suscripciones", "url_checkout")
    op.drop_column("suscripciones", "mercado_pago_id")