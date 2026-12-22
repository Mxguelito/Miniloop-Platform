"""Add append-only administrative clarification records."""
from alembic import op
import sqlalchemy as sa

revision = "b39e56a78c01"
down_revision = "a28d45f67b90"
branch_labels = None
depends_on = None

def upgrade():
    op.add_column("liquidaciones", sa.Column("aclaraciones", sa.JSON(), nullable=True))

def downgrade():
    op.drop_column("liquidaciones", "aclaraciones")
