"""Add expense payment evidence."""
from alembic import op
import sqlalchemy as sa

revision = "a91c42e8b730"
down_revision = "f8a21c90d314"
branch_labels = None
depends_on = None


def upgrade():
    op.create_table(
        "comprobantes_expensas",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("expensa_id", sa.Integer(), sa.ForeignKey("expensas.id"), nullable=False),
        sa.Column("usuario_id", sa.Integer(), sa.ForeignKey("usuarios.id"), nullable=False),
        sa.Column("archivo", sa.LargeBinary(), nullable=False),
        sa.Column("tipo_archivo", sa.String(40), nullable=False),
        sa.Column("estado", sa.String(20), server_default="EN_REVISION", nullable=False),
        sa.Column("creado_en", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column("revisado_por", sa.Integer(), sa.ForeignKey("usuarios.id"), nullable=True),
        sa.Column("revisado_en", sa.DateTime(timezone=True), nullable=True),
        sa.Column("motivo_rechazo", sa.String(500), nullable=True),
        sa.CheckConstraint("estado IN ('EN_REVISION', 'APROBADO', 'RECHAZADO')", name="chk_comprobante_expensa_estado"),
    )
    op.create_index("ix_comprobantes_expensas_expensa_id", "comprobantes_expensas", ["expensa_id"])
    op.create_index("uq_comprobante_expensa_revision", "comprobantes_expensas", ["expensa_id"], unique=True,
                    postgresql_where=sa.text("estado = 'EN_REVISION'"))


def downgrade():
    op.drop_table("comprobantes_expensas")
