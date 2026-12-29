"""Add anonymous hourly security telemetry and audit time index."""
from alembic import op
import sqlalchemy as sa

revision = "d69f02e18c37"
down_revision = "cc34a81e90f2"
branch_labels = None
depends_on = None


def upgrade():
    op.create_table(
        "senal_seguridad",
        sa.Column("hora", sa.DateTime(timezone=True), primary_key=True),
        sa.Column("categoria", sa.String(12), primary_key=True),
        sa.Column("cantidad", sa.BigInteger(), nullable=False),
        sa.CheckConstraint("cantidad > 0", name="ck_senal_seguridad_cantidad"),
        sa.CheckConstraint("categoria IN ('LOGIN_401','LOGIN_403','LOGIN_429','API_401','API_403','API_429')", name="ck_senal_seguridad_categoria"),
    )
    op.create_index("ix_auditoria_admin_accion_creado_en", "auditoria_admin", ["accion", "creado_en"])


def downgrade():
    op.drop_index("ix_auditoria_admin_accion_creado_en", table_name="auditoria_admin")
    op.drop_table("senal_seguridad")
