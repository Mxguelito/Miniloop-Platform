"""Persist operational notification history and read receipts.

Revision ID: a71d92e4c308
Revises: f39d81a2b602
"""
from alembic import op
import sqlalchemy as sa

revision = "a71d92e4c308"
down_revision = "f39d81a2b602"
branch_labels = None
depends_on = None

TABLES = ("pedidos", "entregas", "ventas_presenciales", "comunicados",
          "solicitudes_consorcio", "expensas", "recargos_expensas")


def upgrade():
    op.create_table("notificaciones",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("usuario_id", sa.Integer(), sa.ForeignKey("usuarios.id", ondelete="CASCADE"), nullable=False),
        sa.Column("area", sa.String(20), nullable=False),
        sa.Column("alcance", sa.String(24), nullable=False),
        sa.Column("recurso_id", sa.Integer(), nullable=False),
        sa.Column("titulo", sa.String(120), nullable=False),
        sa.Column("detalle", sa.String(160), nullable=False),
        sa.Column("ruta", sa.String(200), nullable=False),
        sa.Column("creada_en", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column("leida_en", sa.DateTime(timezone=True)))
    op.create_index("ix_notificaciones_usuario_id_id", "notificaciones", ["usuario_id", "id"])
    op.create_table("actividad_vistas",
        sa.Column("usuario_id", sa.Integer(), sa.ForeignKey("usuarios.id", ondelete="CASCADE"), primary_key=True),
        sa.Column("huella", sa.String(64), primary_key=True),
        sa.Column("vista_en", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False))
    # Fanout at mutation time. No personal addresses, payment amounts or free text.
    op.execute("""
    CREATE FUNCTION ml_notificar(a text, s text, r integer, t text, d text, p text,
                                solo integer DEFAULT NULL, excluir integer DEFAULT NULL)
    RETURNS void LANGUAGE sql AS $$
      INSERT INTO notificaciones(usuario_id, area, alcance, recurso_id, titulo, detalle, ruta)
      SELECT DISTINCT u.id, a, s, r, t, d, p FROM usuarios u
      WHERE u.estado = 'ACTIVO' AND (solo IS NULL OR u.id = solo)
        AND (excluir IS NULL OR u.id <> excluir) AND (
        (s = 'usuario' AND u.id = r)
        OR (s = 'comercio' AND EXISTS (
          SELECT 1 FROM usuarios_comercios c WHERE c.usuario_id = u.id AND c.comercio_id = r AND c.rol = 'PROPIETARIO'))
        OR (s = 'repartidor' AND EXISTS (
          SELECT 1 FROM repartidores b WHERE b.usuario_id = u.id AND b.id = r AND b.estado = 'ACTIVO'))
        OR (s IN ('consorcio', 'consorcio_admin', 'unidad') AND EXISTS (
          SELECT 1 FROM usuarios_consorcios m JOIN suscripciones sub ON sub.consorcio_id = m.consorcio_id
          WHERE m.usuario_id = u.id AND sub.estado = 'ACTIVA'
            AND sub.fecha_inicio <= CURRENT_TIMESTAMP AND sub.fecha_vencimiento > CURRENT_TIMESTAMP
            AND ((s = 'consorcio' AND m.consorcio_id = r)
              OR (s = 'consorcio_admin' AND m.consorcio_id = r AND m.rol = 'ADMINISTRADOR')
              OR (s = 'unidad' AND m.unidad_id = r AND EXISTS (
                SELECT 1 FROM unidades un WHERE un.id = r AND un.consorcio_id = m.consorcio_id)))))
        );
    $$;
    """)
    op.execute("""
    CREATE FUNCTION ml_evento_operativo() RETURNS trigger LANGUAGE plpgsql AS $$
    DECLARE comprador integer; negocio integer; comunidad integer; unidad integer;
            titulo text; detalle text;
    BEGIN
      IF TG_TABLE_NAME = 'pedidos' THEN
        IF TG_OP = 'UPDATE' THEN
          IF OLD.estado IS NOT DISTINCT FROM NEW.estado THEN RETURN NEW; END IF;
        END IF;
        titulo := 'Pedido #' || NEW.id;
        detalle := 'Estado: ' || replace(NEW.estado, '_', ' ');
        PERFORM ml_notificar('pedidos','usuario',NEW.usuario_id,titulo,detalle,'/mis-pedidos/' || NEW.id);
        PERFORM ml_notificar('comercio','comercio',NEW.comercio_id,titulo,detalle,'/mis-comercios/' || NEW.comercio_id || '/pedidos/' || NEW.id);
      ELSIF TG_TABLE_NAME = 'entregas' THEN
        IF TG_OP = 'UPDATE' THEN
          IF OLD.estado IS NOT DISTINCT FROM NEW.estado AND OLD.repartidor_id IS NOT DISTINCT FROM NEW.repartidor_id THEN RETURN NEW; END IF;
        END IF;
        SELECT usuario_id, comercio_id INTO comprador, negocio FROM pedidos WHERE id = NEW.pedido_id;
        titulo := 'Entrega de pedido #' || NEW.pedido_id;
        detalle := 'Estado de entrega: ' || replace(NEW.estado, '_', ' ');
        PERFORM ml_notificar('pedidos','usuario',comprador,titulo,detalle,'/mis-pedidos/' || NEW.pedido_id);
        PERFORM ml_notificar('comercio','comercio',negocio,titulo,detalle,'/mis-comercios/' || negocio || '/pedidos/' || NEW.pedido_id);
        IF NEW.repartidor_id IS NOT NULL THEN
          PERFORM ml_notificar('delivery','repartidor',NEW.repartidor_id,'Tu entrega',detalle,'/delivery');
        END IF;
      ELSIF TG_TABLE_NAME = 'ventas_presenciales' THEN
        IF TG_OP = 'UPDATE' THEN
          IF OLD.anulado_en IS NOT DISTINCT FROM NEW.anulado_en THEN RETURN NEW; END IF;
        END IF;
        PERFORM ml_notificar('comercio','comercio',NEW.comercio_id,'Venta presencial #' || NEW.id,
          CASE WHEN NEW.anulado_en IS NULL THEN 'Venta registrada' ELSE 'Venta anulada' END,
          '/mis-comercios/' || NEW.comercio_id || '/ventas');
      ELSIF TG_TABLE_NAME = 'comunicados' THEN
        IF TG_OP = 'INSERT' THEN
          PERFORM ml_notificar('consorcio','consorcio',NEW.consorcio_id,'Nuevo comunicado',
            CASE WHEN NEW.importante THEN 'Aviso importante' ELSE 'Aviso de tu comunidad' END,
            '/consorcios/' || NEW.consorcio_id || '/comunicados',NULL,NEW.autor_id);
        END IF;
      ELSIF TG_TABLE_NAME = 'solicitudes_consorcio' THEN
        IF TG_OP = 'UPDATE' THEN
          IF OLD.estado IS NOT DISTINCT FROM NEW.estado AND OLD.respuesta IS NOT DISTINCT FROM NEW.respuesta THEN RETURN NEW; END IF;
          PERFORM ml_notificar('consorcio','consorcio',NEW.consorcio_id,'Solicitud actualizada',
            'Estado: ' || replace(NEW.estado,'_',' '),'/consorcios/' || NEW.consorcio_id || '/solicitudes',NEW.usuario_id);
        ELSE
          PERFORM ml_notificar('consorcio','consorcio_admin',NEW.consorcio_id,'Nueva solicitud',
            'Un vecino necesita atención','/consorcios/' || NEW.consorcio_id || '/solicitudes',NULL,NEW.usuario_id);
        END IF;
      ELSIF TG_TABLE_NAME = 'expensas' THEN
        IF TG_OP = 'UPDATE' THEN
          IF OLD.estado IS NOT DISTINCT FROM NEW.estado AND OLD.monto_pagado IS NOT DISTINCT FROM NEW.monto_pagado
             AND OLD.fecha_vencimiento IS NOT DISTINCT FROM NEW.fecha_vencimiento THEN RETURN NEW; END IF;
        END IF;
        SELECT consorcio_id INTO comunidad FROM unidades WHERE id = NEW.unidad_id;
        detalle := CASE WHEN NEW.estado = 'PAGADA' THEN 'Pago registrado' ELSE 'Consultá el estado de tu expensa' END;
        PERFORM ml_notificar('consorcio','unidad',NEW.unidad_id,'Expensa #' || NEW.id,detalle,
          '/consorcios/' || comunidad || '/mis-expensas');
      ELSIF TG_TABLE_NAME = 'recargos_expensas' THEN
        IF TG_OP = 'UPDATE' THEN
          IF OLD.anulado_en IS NOT DISTINCT FROM NEW.anulado_en AND OLD.monto_pagado IS NOT DISTINCT FROM NEW.monto_pagado THEN RETURN NEW; END IF;
        END IF;
        SELECT e.unidad_id, u.consorcio_id INTO unidad, comunidad FROM expensas e JOIN unidades u ON u.id=e.unidad_id WHERE e.id=NEW.expensa_id;
        PERFORM ml_notificar('consorcio','unidad',unidad,'Recargo de expensa',
          'Consultá el movimiento de tu cuenta','/consorcios/' || comunidad || '/mis-expensas');
      END IF;
      RETURN NEW;
    END;
    $$;
    """)
    for tabla in TABLES:
        op.execute(f"CREATE TRIGGER ml_notificaciones_evento AFTER INSERT OR UPDATE ON {tabla} FOR EACH ROW EXECUTE FUNCTION ml_evento_operativo()")


def downgrade():
    for tabla in TABLES:
        op.execute(f"DROP TRIGGER ml_notificaciones_evento ON {tabla}")
    op.execute("DROP FUNCTION ml_evento_operativo()")
    op.execute("DROP FUNCTION ml_notificar(text,text,integer,text,text,text,integer,integer)")
    op.drop_table("actividad_vistas")
    op.drop_table("notificaciones")
