"""Read-only, aggregated operator information; no private resident/order details."""
from datetime import UTC, datetime, timedelta
from zoneinfo import ZoneInfo

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from models.cobro_suscripcion import CobroSuscripcion
from models.comercio import Comercio
from models.consorcio import Consorcio
from models.entrega import Entrega
from models.incidencia_entrega import IncidenciaEntrega
from models.reclamo_pedido import ReclamoPedido
from models.pedido import Pedido
from models.repartidor import Repartidor
from models.suscripcion import Suscripcion
from models.usuario import Usuario
from models.zona import Zona
from models.zona_comercial_consorcio import ZonaComercialConsorcio

ARGENTINA = ZoneInfo("America/Argentina/Buenos_Aires")


def obtener_control_plataforma(db: Session, ahora: datetime | None = None) -> dict:
    ahora = ahora or datetime.now(UTC)
    local = ahora.astimezone(ARGENTINA)
    inicio_mes = local.replace(day=1, hour=0, minute=0, second=0, microsecond=0).astimezone(UTC)
    inicio_dia = local.replace(hour=0, minute=0, second=0, microsecond=0).astimezone(UTC)

    def contar(tabla, *filtros):
        return int(db.scalar(select(func.count()).select_from(tabla).where(*filtros)) or 0)

    vigentes = (Suscripcion.estado == "ACTIVA", Suscripcion.fecha_inicio <= ahora,
                Suscripcion.fecha_vencimiento > ahora)
    pedidos_mes = (Pedido.fecha_creacion >= inicio_mes, Pedido.fecha_creacion <= ahora)
    estados_mes = dict(db.execute(select(Pedido.estado, func.count(Pedido.id))
                                  .where(*pedidos_mes).group_by(Pedido.estado)).all())
    cobros = db.execute(select(CobroSuscripcion.moneda, func.count(CobroSuscripcion.id),
                              func.sum(CobroSuscripcion.monto))
                        .where(CobroSuscripcion.fecha_aprobacion >= inicio_mes,
                               CobroSuscripcion.fecha_aprobacion <= ahora)
                        .group_by(CobroSuscripcion.moneda).order_by(CobroSuscripcion.moneda)).all()
    zonas = db.scalars(select(Zona).where(Zona.estado == "ACTIVA").order_by(Zona.nombre, Zona.id)).all()
    comercios_zona = dict(db.execute(select(Comercio.zona_id, func.count(Comercio.id))
                                     .where(Comercio.estado == "ACTIVO").group_by(Comercio.zona_id)).all())
    consorcios_zona = dict(db.execute(select(ZonaComercialConsorcio.zona_id, func.count(Consorcio.id))
                                      .join(Consorcio, Consorcio.id == ZonaComercialConsorcio.consorcio_id)
                                      .where(Consorcio.estado == "ACTIVO")
                                      .group_by(ZonaComercialConsorcio.zona_id)).all())
    repartidores_zona = dict(db.execute(select(Repartidor.zona_id, func.count(Repartidor.id))
                                        .join(Usuario, Usuario.id == Repartidor.usuario_id)
                                        .where(Repartidor.estado == "ACTIVO", Usuario.estado == "ACTIVO")
                                        .group_by(Repartidor.zona_id)).all())

    return {
        "actualizado_en": ahora.isoformat(),
        "periodo": local.strftime("%Y-%m"),
        "usuarios_activos": contar(Usuario, Usuario.estado == "ACTIVO"),
        "consorcios_activos": contar(Consorcio, Consorcio.estado == "ACTIVO"),
        "comercios_activos": contar(Comercio, Comercio.estado == "ACTIVO"),
        "zonas_activas": len(zonas),
        "suscripciones_vigentes": contar(Suscripcion, *vigentes),
        "suscripciones_vencen_7_dias": contar(Suscripcion, *vigentes,
                                              Suscripcion.fecha_vencimiento <= ahora + timedelta(days=7)),
        "pedidos_hoy": contar(Pedido, Pedido.fecha_creacion >= inicio_dia, Pedido.fecha_creacion <= ahora),
        "pedidos_mes": sum(estados_mes.values()),
        "pedidos_mes_entregados": estados_mes.get("ENTREGADO", 0),
        "pedidos_mes_cancelados": estados_mes.get("CANCELADO", 0),
        "pedidos_abiertos": contar(Pedido, Pedido.estado.in_(["PENDIENTE", "PREPARANDO", "LISTO"])),
        "entregas_sin_repartidor": contar(Entrega, Entrega.repartidor_id.is_(None),
                                         Entrega.estado.in_(["PENDIENTE", "SIN_REPARTIDOR"])),
        "reclamos_pendientes": contar(ReclamoPedido, ReclamoPedido.estado != "RESUELTA"),
        "incidencias_abiertas": contar(IncidenciaEntrega, IncidenciaEntrega.estado == "ABIERTA"),
        "consorcios_sin_zona_activa": contar(Consorcio, Consorcio.estado == "ACTIVO",
            ~select(ZonaComercialConsorcio.consorcio_id).join(Zona, Zona.id == ZonaComercialConsorcio.zona_id)
             .where(ZonaComercialConsorcio.consorcio_id == Consorcio.id, Zona.estado == "ACTIVA").exists()),
        "comercios_sin_zona_activa": contar(Comercio, Comercio.estado == "ACTIVO",
                                           ~select(Zona.id).where(Zona.id == Comercio.zona_id,
                                                                   Zona.estado == "ACTIVA").exists()),
        "cobros_suscripcion_mes": [{"moneda": moneda, "cantidad": cantidad, "importe": str(total)}
                                  for moneda, cantidad, total in cobros],
        "cobertura": [{"zona_id": z.id, "nombre": z.nombre, "comercios": comercios_zona.get(z.id, 0),
                        "consorcios": consorcios_zona.get(z.id, 0),
                        "repartidores": repartidores_zona.get(z.id, 0)} for z in zonas],
    }
