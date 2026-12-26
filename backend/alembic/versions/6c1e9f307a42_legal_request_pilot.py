"""Create a fictional legal-request inbox."""
import sqlalchemy as sa
from alembic import op

revision = "6c1e9f307a42"
down_revision = "c2d581a9e304"
branch_labels = None
depends_on = None


def upgrade():
    op.create_table(
        "solicitud_legal",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("referencia", sa.String(36), unique=True, nullable=False),
        sa.Column("tipo", sa.String(20), nullable=False),
        sa.Column("contacto", sa.String(100), nullable=False),
        sa.Column("detalle", sa.String(500), nullable=False),
        sa.Column("estado", sa.String(20), server_default="RECIBIDA", nullable=False),
        sa.Column("creado_en", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column("actualizado_en", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.CheckConstraint("estado IN ('RECIBIDA', 'EN_REVISION', 'CERRADA')", name="ck_solicitud_legal_estado"),
        sa.CheckConstraint("tipo IN ('ACCESO', 'RECTIFICACION', 'SUPRESION', 'BAJA', 'ARREPENTIMIENTO', 'RECLAMO')", name="ck_solicitud_legal_tipo"),
    )


def downgrade():
    raise RuntimeError("No eliminar solicitudes sin un plan de conservación.")
