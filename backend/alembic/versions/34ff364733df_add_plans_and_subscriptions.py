
"""add plans and subscriptions

Revision ID: 34ff364733df
Revises: c48e3aba7bab
Create Date: 2026-12-07 00:27:32.388310

"""

from typing import Sequence, Union
from decimal import Decimal

from alembic import op
import sqlalchemy as sa


# Revision identifiers
revision: str = "34ff364733df"
down_revision: Union[str, Sequence[str], None] = "c48e3aba7bab"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""

    # ==========================================
    # PLANES COMERCIALES
    # ==========================================

    planes = op.create_table(
        "planes",

        sa.Column(
            "id",
            sa.Integer(),
            nullable=False
        ),

        sa.Column(
            "codigo",
            sa.String(length=30),
            nullable=False
        ),

        sa.Column(
            "nombre",
            sa.String(length=80),
            nullable=False
        ),

        sa.Column(
            "precio_mensual",
            sa.Numeric(precision=12, scale=2),
            nullable=False
        ),

        sa.Column(
            "moneda",
            sa.String(length=3),
            nullable=False
        ),

        sa.Column(
            "limite_unidades",
            sa.Integer(),
            nullable=False
        ),

        sa.Column(
            "activo",
            sa.Boolean(),
            nullable=False
        ),

        sa.CheckConstraint(
            "limite_unidades > 0",
            name="ck_planes_limite_positivo"
        ),

        sa.CheckConstraint(
            "precio_mensual > 0",
            name="ck_planes_precio_positivo"
        ),

        sa.PrimaryKeyConstraint("id"),

        sa.UniqueConstraint("codigo")
    )

    # ==========================================
    # CATÁLOGO INICIAL DE PLANES
    # ==========================================

    op.bulk_insert(
        planes,
        [
            {
                "codigo": "essential",
                "nombre": "Essential",
                "precio_mensual": Decimal("120000.00"),
                "moneda": "ARS",
                "limite_unidades": 10,
                "activo": True,
            },
            {
                "codigo": "professional",
                "nombre": "Professional",
                "precio_mensual": Decimal("240000.00"),
                "moneda": "ARS",
                "limite_unidades": 30,
                "activo": True,
            },
            {
                "codigo": "business",
                "nombre": "Business",
                "precio_mensual": Decimal("480000.00"),
                "moneda": "ARS",
                "limite_unidades": 60,
                "activo": True,
            },
        ]
    )

    # ==========================================
    # SUSCRIPCIONES
    # ==========================================

    op.create_table(
        "suscripciones",

        sa.Column(
            "id",
            sa.Integer(),
            nullable=False
        ),

        sa.Column(
            "consorcio_id",
            sa.Integer(),
            nullable=False
        ),

        sa.Column(
            "plan_id",
            sa.Integer(),
            nullable=False
        ),

        sa.Column(
            "estado",
            sa.String(length=20),
            nullable=False
        ),

        sa.Column(
            "precio_contratado",
            sa.Numeric(precision=12, scale=2),
            nullable=False
        ),

        sa.Column(
            "moneda",
            sa.String(length=3),
            nullable=False
        ),

        sa.Column(
            "fecha_creacion",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False
        ),

        sa.Column(
            "fecha_inicio",
            sa.DateTime(timezone=True),
            nullable=True
        ),

        sa.Column(
            "fecha_vencimiento",
            sa.DateTime(timezone=True),
            nullable=True
        ),

        sa.Column(
            "referencia_externa",
            sa.String(length=150),
            nullable=True
        ),

        sa.CheckConstraint(
            "estado != 'ACTIVA' OR "
            "(fecha_inicio IS NOT NULL AND "
            "fecha_vencimiento IS NOT NULL)",
            name="ck_suscripciones_activa_fechas"
        ),

        sa.CheckConstraint(
            "estado IN ('PENDIENTE', 'ACTIVA', "
            "'VENCIDA', 'CANCELADA')",
            name="ck_suscripciones_estado"
        ),

        sa.CheckConstraint(
            "fecha_vencimiento IS NULL OR "
            "(fecha_inicio IS NOT NULL AND "
            "fecha_vencimiento > fecha_inicio)",
            name="ck_suscripciones_fechas"
        ),

        sa.CheckConstraint(
            "precio_contratado > 0",
            name="ck_suscripciones_precio_positivo"
        ),

        sa.ForeignKeyConstraint(
            ["consorcio_id"],
            ["consorcios.id"]
        ),

        sa.ForeignKeyConstraint(
            ["plan_id"],
            ["planes.id"]
        ),

        sa.PrimaryKeyConstraint("id"),

        sa.UniqueConstraint("referencia_externa")
    )

    # ==========================================
    # ÍNDICES
    # ==========================================

    op.create_index(
        op.f("ix_suscripciones_consorcio_id"),
        "suscripciones",
        ["consorcio_id"],
        unique=False
    )

    op.create_index(
        op.f("ix_suscripciones_plan_id"),
        "suscripciones",
        ["plan_id"],
        unique=False
    )

    op.create_index(
        "uq_suscripciones_consorcio_activa",
        "suscripciones",
        ["consorcio_id"],
        unique=True,
        postgresql_where=sa.text("estado = 'ACTIVA'")
    )


def downgrade() -> None:
    """Downgrade schema."""

    op.drop_index(
        "uq_suscripciones_consorcio_activa",
        table_name="suscripciones",
        postgresql_where=sa.text("estado = 'ACTIVA'")
    )

    op.drop_index(
        op.f("ix_suscripciones_plan_id"),
        table_name="suscripciones"
    )

    op.drop_index(
        op.f("ix_suscripciones_consorcio_id"),
        table_name="suscripciones"
    )

    op.drop_table("suscripciones")
    op.drop_table("planes")
