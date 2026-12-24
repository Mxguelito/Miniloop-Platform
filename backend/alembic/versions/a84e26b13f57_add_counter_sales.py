"""Register paid in-person sales separately from orders."""
from alembic import op
import sqlalchemy as sa

revision = "a84e26b13f57"
down_revision = "f73c19a02e45"
branch_labels = None
depends_on = None


def upgrade():
    op.add_column("pedidos", sa.Column("operacion_id", sa.String(36), nullable=True))
    op.add_column("pedidos", sa.Column("huella_operacion", sa.String(64), nullable=True))
    op.create_unique_constraint("uq_pedido_operacion", "pedidos", ["usuario_id", "comercio_id", "operacion_id"])
    op.create_table("ventas_presenciales",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("comercio_id", sa.Integer(), sa.ForeignKey("comercios.id"), nullable=False),
        sa.Column("registrado_por", sa.Integer(), sa.ForeignKey("usuarios.id"), nullable=False),
        sa.Column("operacion_id", sa.String(36), nullable=False),
        sa.Column("fecha", sa.Date(), nullable=False),
        sa.Column("creado_en", sa.DateTime(timezone=True), nullable=False),
        sa.Column("medio_pago", sa.String(20), nullable=False),
        sa.Column("total", sa.Numeric(12,2), nullable=False),
        sa.Column("anulado_en", sa.DateTime(timezone=True)),
        sa.Column("anulado_por", sa.Integer(), sa.ForeignKey("usuarios.id")),
        sa.Column("motivo_anulacion", sa.String(300)),
        sa.UniqueConstraint("comercio_id", "operacion_id", name="uq_venta_operacion"),
        sa.CheckConstraint("total > 0", name="chk_venta_total"),
    )
    op.create_index("ix_ventas_presenciales_comercio_id", "ventas_presenciales", ["comercio_id"])
    op.create_index("ix_ventas_presenciales_fecha", "ventas_presenciales", ["fecha"])
    op.create_table("ventas_presenciales_items",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("venta_id", sa.Integer(), sa.ForeignKey("ventas_presenciales.id"), nullable=False),
        sa.Column("producto_id", sa.Integer(), sa.ForeignKey("productos.id"), nullable=False),
        sa.Column("nombre", sa.String(120), nullable=False),
        sa.Column("cantidad", sa.Integer(), nullable=False),
        sa.Column("precio_unitario", sa.Numeric(10,2), nullable=False),
        sa.CheckConstraint("cantidad > 0 AND precio_unitario > 0", name="chk_venta_item_importes"),
    )
    op.create_index("ix_ventas_presenciales_items_venta_id", "ventas_presenciales_items", ["venta_id"])


def downgrade():
    if (op.get_bind().execute(sa.text("SELECT COUNT(*) FROM ventas_presenciales")).scalar()
            or op.get_bind().execute(sa.text("SELECT COUNT(*) FROM pedidos WHERE operacion_id IS NOT NULL")).scalar()):
        raise RuntimeError("No se permite eliminar el historial de ventas.")
    op.drop_table("ventas_presenciales_items")
    op.drop_table("ventas_presenciales")
    op.drop_constraint("uq_pedido_operacion", "pedidos", type_="unique")
    op.drop_column("pedidos", "huella_operacion")
    op.drop_column("pedidos", "operacion_id")
