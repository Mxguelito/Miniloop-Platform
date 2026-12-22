from alembic import op
import sqlalchemy as sa
revision = "f17c34e56a89"
down_revision = "e06b23d45f78"
branch_labels = None
depends_on = None

def upgrade():
    op.create_table("eventos_consorcio", sa.Column("id", sa.Integer(), primary_key=True), sa.Column("consorcio_id", sa.Integer(), sa.ForeignKey("consorcios.id"), nullable=False), sa.Column("titulo", sa.String(150), nullable=False), sa.Column("categoria", sa.String(30), nullable=False), sa.Column("fecha", sa.Date(), nullable=False), sa.Column("descripcion", sa.String(2000), nullable=False))
    op.create_index("ix_eventos_consorcio_consorcio_id", "eventos_consorcio", ["consorcio_id"])

def downgrade():
    op.drop_table("eventos_consorcio")
