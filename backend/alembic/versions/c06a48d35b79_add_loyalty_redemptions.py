"""Add optional repeat-order eligibility and single-use benefit redemption."""
import sqlalchemy as sa
from alembic import op

revision = "c06a48d35b79"
down_revision = "b95f37c24a68"
branch_labels = None
depends_on = None


def upgrade():
    op.add_column("promociones_comunitarias", sa.Column("minimo_pedidos", sa.Integer(), nullable=False, server_default="0"))
    op.add_column("promociones_comunitarias", sa.Column("version", sa.Integer(), nullable=False, server_default="1"))
    op.create_check_constraint("chk_promocion_minimo", "promociones_comunitarias", "minimo_pedidos BETWEEN 0 AND 20")
    op.create_table("canjes_comunitarios",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("comercio_id", sa.Integer(), sa.ForeignKey("comercios.id"), nullable=False),
        sa.Column("version", sa.Integer(), nullable=False),
        sa.Column("usuario_id", sa.Integer(), sa.ForeignKey("usuarios.id"), nullable=False),
        sa.Column("codigo", sa.String(32), nullable=False, unique=True),
        sa.Column("creado_en", sa.DateTime(timezone=True), nullable=False),
        sa.Column("canjeado_en", sa.DateTime(timezone=True)),
        sa.UniqueConstraint("comercio_id", "version", "usuario_id", name="uq_canje_cliente_version"),
    )


def downgrade():
    if (op.get_bind().execute(sa.text("SELECT COUNT(*) FROM canjes_comunitarios")).scalar()
            or op.get_bind().execute(sa.text("SELECT COUNT(*) FROM promociones_comunitarias WHERE minimo_pedidos > 0")).scalar()):
        raise RuntimeError("No se permite eliminar beneficios de fidelidad registrados.")
    op.drop_table("canjes_comunitarios")
    op.drop_constraint("chk_promocion_minimo", "promociones_comunitarias", type_="check")
    op.drop_column("promociones_comunitarias", "version")
    op.drop_column("promociones_comunitarias", "minimo_pedidos")
