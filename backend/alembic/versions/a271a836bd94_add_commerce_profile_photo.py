"""Add optional public commerce profile photos (existing rows stay unchanged)."""
import sqlalchemy as sa
from alembic import op

revision = "a271a836bd94"
down_revision = "f71a2c9e840b"
branch_labels = None
depends_on = None


def upgrade():
    op.add_column("comercios", sa.Column("foto_perfil_version", sa.String(64), nullable=True))
    op.add_column("comercios", sa.Column("foto_perfil", sa.LargeBinary(), nullable=True))


def downgrade():
    if op.get_bind().execute(sa.text("SELECT COUNT(*) FROM comercios WHERE foto_perfil IS NOT NULL OR foto_perfil_version IS NOT NULL")).scalar():
        raise RuntimeError("No se permite eliminar fotos de comercios cargadas.")
    op.drop_column("comercios", "foto_perfil")
    op.drop_column("comercios", "foto_perfil_version")
