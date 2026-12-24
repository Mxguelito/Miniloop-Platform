"""Add product details and one optimized product image."""
import sqlalchemy as sa
from alembic import op

revision = "d17b59e46c80"
down_revision = "c06a48d35b79"
branch_labels = None
depends_on = None


def upgrade():
    for nombre, longitud in (("categoria_producto", 60), ("presentacion", 80),
                             ("descripcion", 500), ("foto_version", 64)):
        op.add_column("productos", sa.Column(nombre, sa.String(longitud), nullable=True))
    op.create_table("fotos_producto",
        sa.Column("producto_id", sa.Integer(), sa.ForeignKey("productos.id", ondelete="CASCADE"), primary_key=True),
        sa.Column("contenido", sa.LargeBinary(), nullable=False),
    )


def downgrade():
    if op.get_bind().execute(sa.text("""SELECT COUNT(*) FROM productos WHERE
        categoria_producto IS NOT NULL OR presentacion IS NOT NULL OR descripcion IS NOT NULL
        OR foto_version IS NOT NULL""")).scalar() or op.get_bind().execute(
            sa.text("SELECT COUNT(*) FROM fotos_producto")).scalar():
        raise RuntimeError("No se permite eliminar las fichas de productos cargadas.")
    op.drop_table("fotos_producto")
    for nombre in ("foto_version", "descripcion", "presentacion", "categoria_producto"):
        op.drop_column("productos", nombre)
