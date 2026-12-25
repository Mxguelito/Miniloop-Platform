"""Private order support requests for pickup and delivery."""
from alembic import op
import sqlalchemy as sa

revision = "f71a2c9e840b"
down_revision = "c93f01a6b52d"
branch_labels = None
depends_on = None


def upgrade():
    op.create_table("reclamos_pedido",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("pedido_id", sa.Integer(), sa.ForeignKey("pedidos.id"), nullable=False),
        sa.Column("reportante_id", sa.Integer(), sa.ForeignKey("usuarios.id"), nullable=False),
        sa.Column("rol_reportante", sa.String(10), nullable=False),
        sa.Column("motivo", sa.String(40), nullable=False),
        sa.Column("descripcion", sa.Text(), nullable=False),
        sa.Column("estado", sa.String(15), server_default="ABIERTA", nullable=False),
        sa.Column("creado_en", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column("revisado_en", sa.DateTime(timezone=True)),
        sa.Column("revisado_por_id", sa.Integer(), sa.ForeignKey("usuarios.id")),
        sa.Column("resuelto_en", sa.DateTime(timezone=True)),
        sa.Column("resuelto_por_id", sa.Integer(), sa.ForeignKey("usuarios.id")),
        sa.Column("respuesta", sa.Text()),
        sa.CheckConstraint("estado IN ('ABIERTA','EN_REVISION','RESUELTA')", name="chk_reclamo_estado"),
        sa.CheckConstraint("rol_reportante IN ('CLIENTE','COMERCIO')", name="chk_reclamo_rol"))
    op.create_index("ix_reclamos_estado_id", "reclamos_pedido", ["estado", "id"])
    op.create_index("ix_reclamos_pedido_reportante", "reclamos_pedido", ["pedido_id", "reportante_id"])
    op.create_index("uq_reclamo_activo_reportante", "reclamos_pedido",
        ["pedido_id", "reportante_id", "rol_reportante"], unique=True,
        postgresql_where=sa.text("estado <> 'RESUELTA'"), sqlite_where=sa.text("estado <> 'RESUELTA'"))


def downgrade():
    if op.get_bind().scalar(sa.text("SELECT count(*) FROM reclamos_pedido")):
        raise RuntimeError("No se puede eliminar el historial de reclamos")
    op.drop_table("reclamos_pedido")
