"""Add announcement read confirmations."""
from alembic import op
import sqlalchemy as sa

revision = "c84f01b23d56"
down_revision = "b73e90a12c45"
branch_labels = None
depends_on = None


def upgrade():
    op.create_table("lecturas_comunicados",
        sa.Column("comunicado_id", sa.Integer(), sa.ForeignKey("comunicados.id", ondelete="CASCADE"), primary_key=True),
        sa.Column("usuario_id", sa.Integer(), sa.ForeignKey("usuarios.id", ondelete="CASCADE"), primary_key=True),
        sa.Column("fecha_lectura", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False))


def downgrade():
    op.drop_table("lecturas_comunicados")
