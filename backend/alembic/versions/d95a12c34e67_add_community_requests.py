"""Add community requests."""
from alembic import op
import sqlalchemy as sa

revision = "d95a12c34e67"
down_revision = "c84f01b23d56"
branch_labels = None
depends_on = None


def upgrade():
    op.create_table("solicitudes_consorcio",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("consorcio_id", sa.Integer(), sa.ForeignKey("consorcios.id"), nullable=False),
        sa.Column("usuario_id", sa.Integer(), sa.ForeignKey("usuarios.id"), nullable=False),
        sa.Column("titulo", sa.String(150), nullable=False),
        sa.Column("descripcion", sa.Text(), nullable=False),
        sa.Column("categoria", sa.String(30), nullable=False),
        sa.Column("estado", sa.String(20), server_default="PENDIENTE", nullable=False),
        sa.Column("respuesta", sa.Text()),
        sa.Column("actualizado_por", sa.Integer(), sa.ForeignKey("usuarios.id")),
        sa.Column("creado_en", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column("actualizado_en", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.CheckConstraint("estado IN ('PENDIENTE', 'EN_PROCESO', 'RESUELTA')", name="chk_solicitud_estado"))
    op.create_index("ix_solicitudes_consorcio_consorcio_id", "solicitudes_consorcio", ["consorcio_id"])


def downgrade():
    op.drop_table("solicitudes_consorcio")
