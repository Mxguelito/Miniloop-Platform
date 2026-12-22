"""Add private community documents."""
from alembic import op
import sqlalchemy as sa
revision = "e06b23d45f78"
down_revision = "d95a12c34e67"
branch_labels = None
depends_on = None


def upgrade():
    op.create_table("documentos_consorcio",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("consorcio_id", sa.Integer(), sa.ForeignKey("consorcios.id"), nullable=False),
        sa.Column("autor_id", sa.Integer(), sa.ForeignKey("usuarios.id"), nullable=False),
        sa.Column("titulo", sa.String(150), nullable=False),
        sa.Column("categoria", sa.String(30), nullable=False),
        sa.Column("archivo", sa.LargeBinary(), nullable=False),
        sa.Column("creado_en", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False))
    op.create_index("ix_documentos_consorcio_consorcio_id", "documentos_consorcio", ["consorcio_id"])


def downgrade():
    op.drop_table("documentos_consorcio")
