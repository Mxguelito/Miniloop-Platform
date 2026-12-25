"""Administrative incident audit and private notifications."""
from alembic import op
import sqlalchemy as sa

revision = "c93f01a6b52d"
down_revision = "b82e03f5d419"
branch_labels = None
depends_on = None


def upgrade():
    op.add_column("incidencias_entrega", sa.Column("resuelto_por_id", sa.Integer(), nullable=True))
    op.create_foreign_key("fk_incidencias_resuelto_por", "incidencias_entrega", "usuarios", ["resuelto_por_id"], ["id"])
    op.add_column("incidencias_entrega", sa.Column("nota_resolucion", sa.Text(), nullable=True))
    op.execute("""
      CREATE FUNCTION ml_evento_incidencia_admin() RETURNS trigger LANGUAGE plpgsql AS $$
      BEGIN
        IF TG_OP = 'UPDATE' THEN
          IF OLD.estado IS NOT DISTINCT FROM NEW.estado THEN RETURN NEW; END IF;
        END IF;
        INSERT INTO notificaciones(usuario_id, area, alcance, recurso_id, titulo, detalle, ruta)
        SELECT id, 'delivery', 'plataforma_admin', NEW.id, 'Incidencia #' || NEW.id,
          CASE WHEN NEW.estado = 'ABIERTA' THEN 'Requiere revisión administrativa' ELSE 'Incidencia cerrada' END,
          '/admin/delivery?entrega=' || NEW.entrega_id
        FROM usuarios WHERE estado = 'ACTIVO' AND rol_global = 'SUPER_ADMIN';
        RETURN NEW;
      END;
      $$;
    """)
    op.execute("CREATE TRIGGER ml_incidencia_admin AFTER INSERT OR UPDATE OF estado ON incidencias_entrega FOR EACH ROW EXECUTE FUNCTION ml_evento_incidencia_admin()")


def downgrade():
    op.execute("DROP TRIGGER ml_incidencia_admin ON incidencias_entrega")
    op.execute("DROP FUNCTION ml_evento_incidencia_admin")
    op.drop_constraint("fk_incidencias_resuelto_por", "incidencias_entrega", type_="foreignkey")
    op.drop_column("incidencias_entrega", "nota_resolucion")
    op.drop_column("incidencias_entrega", "resuelto_por_id")
