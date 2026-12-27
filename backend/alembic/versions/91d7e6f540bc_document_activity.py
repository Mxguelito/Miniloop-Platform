"""Audit publication and removal of community documents."""
from alembic import op
import sqlalchemy as sa

revision = "91d7e6f540bc"
down_revision = "8e4b1d630fa2"
branch_labels = None
depends_on = None


def upgrade():
    op.create_table(
        "eventos_documento_consorcio",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("consorcio_id", sa.Integer(), nullable=False),
        sa.Column("documento_id", sa.Integer(), nullable=False),
        sa.Column("actor_id", sa.Integer(), nullable=False),
        sa.Column("accion", sa.String(20), nullable=False),
        sa.Column("creado_en", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
    )
    op.create_index("ix_eventos_documento_consorcio_consorcio_id", "eventos_documento_consorcio", ["consorcio_id"])


def downgrade():
    raise RuntimeError("No eliminar la evidencia de actividad sin un plan de conservación.")
