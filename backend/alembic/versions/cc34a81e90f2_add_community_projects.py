"""Community projects, expense associations and append-only history."""
from alembic import op
import sqlalchemy as sa

revision = "cc34a81e90f2"
down_revision = "d4a6b8c2e901"
branch_labels = None
depends_on = None


def upgrade():
    op.create_table("proyectos_comunidad",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("consorcio_id", sa.Integer(), sa.ForeignKey("consorcios.id"), nullable=False),
        sa.Column("titulo", sa.String(120), nullable=False),
        sa.Column("descripcion", sa.Text(), nullable=False),
        sa.Column("presupuesto", sa.Numeric(12, 2), nullable=True),
        sa.Column("etapa", sa.Integer(), server_default="0", nullable=False),
        sa.Column("cancelado", sa.Boolean(), server_default=sa.false(), nullable=False),
        sa.Column("version", sa.Integer(), server_default="1", nullable=False),
        sa.Column("creado_en", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.CheckConstraint("etapa BETWEEN 0 AND 4", name="chk_proyecto_etapa"),
        sa.CheckConstraint("presupuesto IS NULL OR presupuesto > 0", name="chk_proyecto_presupuesto"),
    )
    op.create_index("ix_proyectos_comunidad_consorcio_id_id", "proyectos_comunidad", ["consorcio_id", "id"])
    op.create_table("gastos_proyectos_comunidad",
        sa.Column("gasto_id", sa.Integer(), sa.ForeignKey("gastos.id"), primary_key=True),
        sa.Column("proyecto_id", sa.Integer(), sa.ForeignKey("proyectos_comunidad.id"), nullable=False),
    )
    op.create_index("ix_gastos_proyectos_comunidad_proyecto_id", "gastos_proyectos_comunidad", ["proyecto_id"])
    op.create_table("eventos_proyectos_comunidad",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("proyecto_id", sa.Integer(), sa.ForeignKey("proyectos_comunidad.id"), nullable=False),
        sa.Column("actor_id", sa.Integer(), nullable=False),
        sa.Column("accion", sa.String(24), nullable=False),
        sa.Column("etapa", sa.Integer(), nullable=False),
        sa.Column("nota", sa.Text(), nullable=False),
        sa.Column("gasto_id", sa.Integer(), nullable=True),
        sa.Column("creado_en", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
    )
    op.create_index("ix_eventos_proyectos_proyecto_id_id", "eventos_proyectos_comunidad", ["proyecto_id", "id"])


def downgrade():
    op.drop_table("eventos_proyectos_comunidad")
    op.drop_table("gastos_proyectos_comunidad")
    op.drop_table("proyectos_comunidad")
