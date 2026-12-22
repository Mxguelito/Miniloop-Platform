"""Preserve historical liquidation snapshots."""
from alembic import op
import sqlalchemy as sa

revision = "a28d45f67b90"
down_revision = "f17c34e56a89"
branch_labels = None
depends_on = None

def upgrade():
    op.add_column("liquidaciones", sa.Column("cierre_historico", sa.JSON(), nullable=True))

def downgrade():
    op.drop_column("liquidaciones", "cierre_historico")
