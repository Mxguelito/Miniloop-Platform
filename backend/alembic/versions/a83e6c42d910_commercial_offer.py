"""Persist immutable individual offer documents and terminal decisions."""
from alembic import op
import sqlalchemy as sa

revision = "a83e6c42d910"
down_revision = "91d7e6f540bc"
branch_labels = None
depends_on = None


def upgrade():
    op.create_table(
        "ofertas_consorcio",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("referencia", sa.String(36), unique=True, nullable=False),
        sa.Column("consorcio_id", sa.Integer(), sa.ForeignKey("consorcios.id"), nullable=False),
        sa.Column("destinatario_id", sa.Integer(), sa.ForeignKey("usuarios.id"), nullable=False),
        sa.Column("emisor_id", sa.Integer(), sa.ForeignKey("usuarios.id"), nullable=False),
        sa.Column("monto_ars", sa.Integer(), nullable=False),
        sa.Column("texto", sa.Text(), nullable=False),
        sa.Column("sha256", sa.String(64), nullable=False),
        sa.Column("estado", sa.String(20), nullable=False),
        sa.Column("creado_en", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column("vence_en", sa.DateTime(timezone=True), nullable=False),
        sa.Column("resuelto_en", sa.DateTime(timezone=True), nullable=True),
        sa.Column("resuelto_por", sa.Integer(), sa.ForeignKey("usuarios.id"), nullable=True),
        sa.CheckConstraint("monto_ars > 0 AND monto_ars <= 100000000", name="ck_oferta_monto"),
        sa.CheckConstraint("estado IN ('ENVIADA','ACEPTADA','RECHAZADA','RETIRADA')", name="ck_oferta_estado"),
    )
    op.create_index("ix_ofertas_consorcio_consorcio_id", "ofertas_consorcio", ["consorcio_id"])
    op.create_index("uq_oferta_enviada_consorcio", "ofertas_consorcio", ["consorcio_id"], unique=True,
                    postgresql_where=sa.text("estado = 'ENVIADA'"))


def downgrade():
    raise RuntimeError("No eliminar evidencias contractuales sin un plan de conservación.")
