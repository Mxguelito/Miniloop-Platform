"""Add one private numeric shop rating per completed order."""
import sqlalchemy as sa
from alembic import op

revision = "f39d81a2b602"
down_revision = "e28c70f3a591"
branch_labels = None
depends_on = None


def upgrade():
    op.create_table("valoraciones_comercios",
        sa.Column("pedido_id", sa.Integer(), sa.ForeignKey("pedidos.id", ondelete="CASCADE"), primary_key=True),
        sa.Column("puntuacion", sa.Integer(), nullable=False),
        sa.CheckConstraint("puntuacion BETWEEN 1 AND 5", name="ck_valoraciones_comercios_puntuacion"),
    )


def downgrade():
    if op.get_bind().execute(sa.text("SELECT COUNT(*) FROM valoraciones_comercios")).scalar():
        raise RuntimeError("No se permite eliminar valoraciones registradas.")
    op.drop_table("valoraciones_comercios")
