"""Add announcement category and priority."""
from alembic import op
import sqlalchemy as sa

revision = "b73e90a12c45"
down_revision = "a91c42e8b730"
branch_labels = None
depends_on = None


def upgrade():
    op.add_column("comunicados", sa.Column("categoria", sa.String(30), nullable=False, server_default="GENERAL"))
    op.add_column("comunicados", sa.Column("importante", sa.Boolean(), nullable=False, server_default=sa.false()))


def downgrade():
    op.drop_column("comunicados", "importante")
    op.drop_column("comunicados", "categoria")
