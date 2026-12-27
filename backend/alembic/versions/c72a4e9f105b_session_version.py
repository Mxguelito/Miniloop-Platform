"""Add account-wide session revocation generation."""
from alembic import op
import sqlalchemy as sa

revision = "c72a4e9f105b"
down_revision = "8f40a06c2d91"
branch_labels = None
depends_on = None


def upgrade():
    op.add_column("usuarios", sa.Column("session_version", sa.BigInteger(), nullable=False, server_default="0"))


def downgrade():
    raise RuntimeError("No reactivar sesiones previamente revocadas.")
