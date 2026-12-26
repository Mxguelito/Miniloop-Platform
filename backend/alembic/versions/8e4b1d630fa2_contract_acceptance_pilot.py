"""Retain exact versions of fictional contract acceptances."""
import sqlalchemy as sa
from alembic import op

revision = "8e4b1d630fa2"
down_revision = "6c1e9f307a42"
branch_labels = None
depends_on = None


def upgrade():
    op.create_table(
        "aceptacion_contrato_piloto",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("referencia", sa.String(36), nullable=False, unique=True),
        sa.Column("consorcio_id", sa.Integer(), sa.ForeignKey("consorcios.id"), nullable=False),
        sa.Column("usuario_id", sa.Integer(), sa.ForeignKey("usuarios.id"), nullable=False),
        sa.Column("version", sa.String(40), nullable=False),
        sa.Column("titulo", sa.String(150), nullable=False),
        sa.Column("texto", sa.Text(), nullable=False),
        sa.Column("sha256", sa.String(64), nullable=False),
        sa.Column("creado_en", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.UniqueConstraint("consorcio_id", "usuario_id", "version", name="uq_contrato_piloto_actor_version"),
    )


def downgrade():
    raise RuntimeError("No eliminar evidencias de aceptación sin un plan de conservación.")
