"""Archive evidence independently of operational records."""
from alembic import op
import sqlalchemy as sa
revision = "c40f67b89d12"
down_revision = "b39e56a78c01"
branch_labels = None
depends_on = None

def upgrade():
    op.create_table("archivos_liquidaciones",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("liquidacion_id", sa.Integer(), sa.ForeignKey("liquidaciones.id"), nullable=False),
        sa.Column("origen", sa.String(20), nullable=False),
        sa.Column("origen_id", sa.Integer(), nullable=False),
        sa.Column("unidad_id", sa.Integer(), nullable=True),
        sa.Column("tipo", sa.String(100), nullable=False),
        sa.Column("sha256", sa.String(64), nullable=False),
        sa.Column("contenido", sa.LargeBinary(), nullable=False),
        sa.UniqueConstraint("liquidacion_id", "origen", "origen_id", name="uq_archivo_liquidacion_origen"))
    op.create_index("ix_archivos_liquidaciones_liquidacion_id", "archivos_liquidaciones", ["liquidacion_id"])

def downgrade():
    op.drop_table("archivos_liquidaciones")
