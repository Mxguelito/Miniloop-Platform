"""Scope operational audit records to their originating consorcio."""
from alembic import op
import sqlalchemy as sa

revision = "8f40a06c2d91"
down_revision = "a83e6c42d910"
branch_labels = None
depends_on = None


def upgrade():
    op.add_column("auditoria_admin", sa.Column("consorcio_id", sa.Integer(), nullable=True))
    op.create_index("ix_auditoria_admin_consorcio_id", "auditoria_admin", ["consorcio_id"])


def downgrade():
    raise RuntimeError("No eliminar el ámbito de las evidencias de auditoría.")
