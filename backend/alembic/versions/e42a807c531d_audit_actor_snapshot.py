"""Preserve observed actor roles without backfilling historical events."""
from alembic import op
import sqlalchemy as sa

revision = "e42a807c531d"
down_revision = "d69f02e18c37"
branch_labels = None
depends_on = None


def upgrade():
    op.add_column("auditoria_admin", sa.Column("actor_rol_global_evento", sa.String(30), nullable=True))
    op.add_column("auditoria_admin", sa.Column("actor_rol_consorcio_evento", sa.String(30), nullable=True))
    op.create_index("ix_auditoria_admin_rol_evento_id", "auditoria_admin", ["actor_rol_global_evento", "id"])
    op.create_index("ix_auditoria_admin_actor_id_id", "auditoria_admin", ["actor_id", "id"])
    op.create_index("ix_auditoria_admin_consorcio_id_id", "auditoria_admin", ["consorcio_id", "id"])


def downgrade():
    op.drop_index("ix_auditoria_admin_consorcio_id_id", table_name="auditoria_admin")
    op.drop_index("ix_auditoria_admin_actor_id_id", table_name="auditoria_admin")
    op.drop_index("ix_auditoria_admin_rol_evento_id", table_name="auditoria_admin")
    op.drop_column("auditoria_admin", "actor_rol_consorcio_evento")
    op.drop_column("auditoria_admin", "actor_rol_global_evento")
