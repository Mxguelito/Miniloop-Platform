"""Protect audit rows against routine mutation; add cursor lookup indexes."""
from alembic import op

revision = "f71c32d58ae0"
down_revision = "e42a807c531d"
branch_labels = None
depends_on = None


def upgrade():
    op.create_index("ix_auditoria_admin_objeto_id", "auditoria_admin", ["objeto_tipo", "objeto_id", "id"])
    op.create_index("ix_auditoria_admin_accion_id", "auditoria_admin", ["accion", "id"])
    if op.get_bind().dialect.name == "postgresql":
        op.execute("""CREATE FUNCTION impedir_mutacion_auditoria() RETURNS trigger LANGUAGE plpgsql AS $$
        BEGIN RAISE EXCEPTION 'audit history is append-only' USING ERRCODE = '55000'; END;
        $$""")
        op.execute("""CREATE TRIGGER auditoria_admin_solo_insercion
        BEFORE UPDATE OR DELETE OR TRUNCATE ON auditoria_admin
        FOR EACH STATEMENT EXECUTE FUNCTION impedir_mutacion_auditoria()""")


def downgrade():
    if op.get_bind().dialect.name == "postgresql":
        op.execute("DROP TRIGGER auditoria_admin_solo_insercion ON auditoria_admin")
        op.execute("DROP FUNCTION impedir_mutacion_auditoria()")
    op.drop_index("ix_auditoria_admin_accion_id", table_name="auditoria_admin")
    op.drop_index("ix_auditoria_admin_objeto_id", table_name="auditoria_admin")
