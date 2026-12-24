"""Add private per-user product favorites."""
import sqlalchemy as sa
from alembic import op

revision = "e28c70f3a591"
down_revision = "d17b59e46c80"
branch_labels = None
depends_on = None


def upgrade():
    op.create_table("productos_favoritos",
        sa.Column("usuario_id", sa.Integer(), sa.ForeignKey("usuarios.id", ondelete="CASCADE"), primary_key=True),
        sa.Column("producto_id", sa.Integer(), sa.ForeignKey("productos.id", ondelete="CASCADE"), primary_key=True),
    )
    op.create_index("ix_productos_favoritos_producto_id", "productos_favoritos", ["producto_id"])


def downgrade():
    if op.get_bind().execute(sa.text("SELECT COUNT(*) FROM productos_favoritos")).scalar():
        raise RuntimeError("No se permite eliminar favoritos registrados.")
    op.drop_index("ix_productos_favoritos_producto_id", table_name="productos_favoritos")
    op.drop_table("productos_favoritos")
