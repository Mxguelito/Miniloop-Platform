"""Persist privileged TOTP replay protection and attempt counters."""
import sqlalchemy as sa
from alembic import op

revision = "b17c4a902e61"
down_revision = "a271a836bd94"
branch_labels = None
depends_on = None


def upgrade():
    op.add_column("usuarios", sa.Column("mfa_last_step", sa.BigInteger(), nullable=True))
    op.add_column("usuarios", sa.Column("mfa_attempt_window", sa.BigInteger(), nullable=True))
    op.add_column("usuarios", sa.Column("mfa_attempt_count", sa.Integer(), nullable=True))


def downgrade():
    raise RuntimeError("No revertir contadores MFA: requiere plan de seguridad y recuperación.")
