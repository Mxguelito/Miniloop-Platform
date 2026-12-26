"""Record administrative mutations in a persistent audit ledger."""
import sqlalchemy as sa
from alembic import op

revision = "c2d581a9e304"
down_revision = "b17c4a902e61"
branch_labels = None
depends_on = None


def upgrade():
    op.create_table(
        "auditoria_admin",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("actor_id", sa.Integer(), nullable=False),
        sa.Column("accion", sa.String(50), nullable=False),
        sa.Column("objeto_tipo", sa.String(30), nullable=False),
        sa.Column("objeto_id", sa.Integer(), nullable=False),
        sa.Column("creado_en", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
    )
    op.create_index("ix_auditoria_admin_accion", "auditoria_admin", ["accion"])


def downgrade():
    raise RuntimeError("No eliminar historial de auditoría sin un plan de conservación.")
