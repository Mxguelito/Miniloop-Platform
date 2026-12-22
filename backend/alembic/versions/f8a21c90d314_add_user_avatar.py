"""Add optional user avatar."""
from alembic import op
import sqlalchemy as sa

revision = "f8a21c90d314"
down_revision = "d0080459c0bf"
branch_labels = None
depends_on = None

def upgrade():
    op.add_column("usuarios", sa.Column("foto_perfil", sa.LargeBinary(), nullable=True))

def downgrade():
    op.drop_column("usuarios", "foto_perfil")
