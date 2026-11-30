
"""add income type

Revision ID: 3a6f3a1a41dd
Revises: e816603e1b42
Create Date: 2026-11-29 19:32:00.182679

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = "3a6f3a1a41dd"
down_revision: Union[str, Sequence[str], None] = "e816603e1b42"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:

    # 1. Agregar la columna temporalmente como nullable
    op.add_column(
        "ingresos",
        sa.Column(
            "tipo",
            sa.String(length=20),
            nullable=True
        )
    )

    # 2. Clasificar los pagos de expensas existentes
    op.execute(
        """
        UPDATE ingresos
        SET tipo = 'EXPENSA'
        WHERE concepto LIKE 'Pago expensa - Unidad %'
        """
    )

    # 3. Clasificar los ingresos manuales existentes
    op.execute(
        """
        UPDATE ingresos
        SET tipo = 'MANUAL'
        WHERE tipo IS NULL
        """
    )

    # 4. Establecer la columna como obligatoria
    op.alter_column(
        "ingresos",
        "tipo",
        existing_type=sa.String(length=20),
        nullable=False
    )


def downgrade() -> None:

    op.drop_column("ingresos", "tipo")
