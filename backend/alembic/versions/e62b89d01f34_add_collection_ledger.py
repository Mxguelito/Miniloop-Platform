"""Record due dates, percentage surcharges and linked collections."""
from alembic import op
import sqlalchemy as sa

revision = "e62b89d01f34"
down_revision = "d51a78c90e23"
branch_labels = None
depends_on = None


def upgrade():
    op.add_column("expensas", sa.Column("fecha_vencimiento", sa.Date(), nullable=True))
    op.add_column("expensas", sa.Column("monto_pagado", sa.Numeric(12, 2), server_default="0", nullable=False))
    op.execute("UPDATE expensas SET monto_pagado = monto WHERE estado = 'PAGADA'")
    op.create_check_constraint("chk_expensa_monto_pagado", "expensas", "monto_pagado >= 0 AND monto_pagado <= monto")
    op.create_table("recargos_expensas",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("expensa_id", sa.Integer(), sa.ForeignKey("expensas.id"), nullable=False),
        sa.Column("tipo", sa.String(20), nullable=False),
        sa.Column("periodo", sa.String(7), nullable=False),
        sa.Column("base", sa.Numeric(12, 2), nullable=False),
        sa.Column("porcentaje", sa.Numeric(7, 2), nullable=False),
        sa.Column("monto", sa.Numeric(12, 2), nullable=False),
        sa.Column("monto_pagado", sa.Numeric(12, 2), nullable=False, server_default="0"),
        sa.Column("motivo", sa.String(500), nullable=False),
        sa.Column("fecha", sa.Date(), nullable=False),
        sa.Column("creado_por", sa.Integer(), sa.ForeignKey("usuarios.id"), nullable=False),
        sa.Column("anulado_en", sa.Date()),
        sa.Column("anulado_por", sa.Integer(), sa.ForeignKey("usuarios.id")),
        sa.Column("motivo_anulacion", sa.String(500)),
        sa.CheckConstraint("tipo IN ('INTERES', 'MULTA')", name="chk_recargo_tipo"),
        sa.CheckConstraint("monto > 0 AND base > 0 AND porcentaje > 0", name="chk_recargo_importes"),
        sa.CheckConstraint("monto_pagado >= 0 AND monto_pagado <= monto", name="chk_recargo_pagado"),
    )
    op.create_index("uq_recargo_expensa_tipo_periodo", "recargos_expensas", ["expensa_id", "tipo", "periodo"], unique=True, postgresql_where=sa.text("anulado_en IS NULL"))
    op.create_index("ix_recargos_expensas_expensa_id", "recargos_expensas", ["expensa_id"])
    for col, target in (("expensa_id", "expensas"), ("recargo_id", "recargos_expensas"), ("registrado_por", "usuarios")):
        op.add_column("ingresos", sa.Column(col, sa.Integer(), nullable=True))
        op.create_foreign_key("fk_ingresos_" + col, "ingresos", target, [col], ["id"])
    op.add_column("ingresos", sa.Column("operacion_id", sa.String(36), nullable=True))
    op.create_unique_constraint("uq_ingresos_operacion_id", "ingresos", ["operacion_id"])
    for col in ("expensa_id", "recargo_id"):
        op.create_index("ix_ingresos_" + col, "ingresos", [col])


def downgrade():
    # Reverting the ledger could erase payment provenance; refuse if it contains activity.
    conn = op.get_bind()
    if conn.execute(sa.text("SELECT COUNT(*) FROM ingresos WHERE expensa_id IS NOT NULL OR recargo_id IS NOT NULL")).scalar() or conn.execute(sa.text("SELECT COUNT(*) FROM recargos_expensas")).scalar() or conn.execute(sa.text("SELECT COUNT(*) FROM expensas WHERE fecha_vencimiento IS NOT NULL")).scalar():
        raise RuntimeError("Hay registros de cobranza; no se permite perder su trazabilidad.")
    for col in ("expensa_id", "recargo_id"):
        op.drop_index("ix_ingresos_" + col, table_name="ingresos")
    op.drop_constraint("uq_ingresos_operacion_id", "ingresos", type_="unique")
    op.drop_column("ingresos", "operacion_id")
    for col in ("expensa_id", "recargo_id", "registrado_por"):
        op.drop_constraint("fk_ingresos_" + col, "ingresos", type_="foreignkey")
        op.drop_column("ingresos", col)
    op.drop_table("recargos_expensas")
    op.drop_constraint("chk_expensa_monto_pagado", "expensas", type_="check")
    op.drop_column("expensas", "monto_pagado")
    op.drop_column("expensas", "fecha_vencimiento")
