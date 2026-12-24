"""Opt-in Web Push queue; no historical backfill or external calls."""
from alembic import op
import sqlalchemy as sa

revision = "b82e03f5d419"
down_revision = "a71d92e4c308"
branch_labels = None
depends_on = None


def upgrade():
    op.create_table("push_suscripciones",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("usuario_id", sa.Integer(), sa.ForeignKey("usuarios.id", ondelete="CASCADE"), nullable=False),
        sa.Column("huella", sa.String(64), unique=True, nullable=False),
        sa.Column("endpoint", sa.Text(), nullable=False),
        sa.Column("p256dh", sa.String(100), nullable=False),
        sa.Column("auth", sa.String(32), nullable=False),
        sa.Column("vence_en", sa.DateTime(timezone=True), nullable=False))
    op.create_index("ix_push_suscripciones_usuario_id", "push_suscripciones", ["usuario_id"])
    op.create_table("push_envios",
        sa.Column("notificacion_id", sa.Integer(), sa.ForeignKey("notificaciones.id", ondelete="CASCADE"), primary_key=True),
        sa.Column("suscripcion_id", sa.Integer(), sa.ForeignKey("push_suscripciones.id", ondelete="CASCADE"), primary_key=True),
        sa.Column("intentos", sa.Integer(), server_default="0", nullable=False),
        sa.Column("proximo_intento", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False))
    op.create_index("ix_push_envios_pendientes", "push_envios", ["proximo_intento"])
    op.execute("""
      CREATE FUNCTION ml_encolar_push() RETURNS trigger LANGUAGE plpgsql AS $$
      BEGIN
        INSERT INTO push_envios(notificacion_id, suscripcion_id)
          SELECT NEW.id, id FROM push_suscripciones
          WHERE usuario_id=NEW.usuario_id AND vence_en>CURRENT_TIMESTAMP;
        RETURN NEW;
      END;
      $$;
    """)
    op.execute("CREATE TRIGGER ml_push_evento AFTER INSERT ON notificaciones FOR EACH ROW EXECUTE FUNCTION ml_encolar_push()")


def downgrade():
    op.execute("DROP TRIGGER ml_push_evento ON notificaciones")
    op.execute("DROP FUNCTION ml_encolar_push()")
    op.drop_table("push_envios")
    op.drop_table("push_suscripciones")
