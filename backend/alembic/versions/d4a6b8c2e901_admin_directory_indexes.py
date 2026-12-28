"""Index membership lookups for paginated platform directories."""
from alembic import op

revision = "d4a6b8c2e901"
down_revision = "c72a4e9f105b"
branch_labels = None
depends_on = None

def upgrade():
    op.create_index("ix_usuarios_consorcios_usuario_id", "usuarios_consorcios", ["usuario_id"])
    op.create_index("ix_usuarios_consorcios_consorcio_id", "usuarios_consorcios", ["consorcio_id"])
    op.create_index("ix_usuarios_comercios_usuario_id", "usuarios_comercios", ["usuario_id"])

def downgrade():
    op.drop_index("ix_usuarios_comercios_usuario_id", table_name="usuarios_comercios")
    op.drop_index("ix_usuarios_consorcios_consorcio_id", table_name="usuarios_consorcios")
    op.drop_index("ix_usuarios_consorcios_usuario_id", table_name="usuarios_consorcios")
