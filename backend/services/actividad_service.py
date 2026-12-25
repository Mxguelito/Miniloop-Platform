"""Read-only operational inbox. Authorization is derived from current memberships."""
from datetime import datetime, timedelta, timezone
from zoneinfo import ZoneInfo

from sqlalchemy import select, and_, or_

from models.pedido import Pedido
from models.usuario import Usuario
from models.incidencia_entrega import IncidenciaEntrega
from models.reclamo_pedido import ReclamoPedido
from models.entrega import Entrega
from models.usuario_comercio import UsuarioComercio
from models.usuario_consorcio import UsuarioConsorcio
from models.suscripcion import Suscripcion
from models.comunicado import Comunicado, LecturaComunicado
from models.solicitud_consorcio import SolicitudConsorcio
from models.expensa import Expensa
from models.unidad import Unidad
from models.repartidor import Repartidor
from models.zona import Zona
from models.venta_presencial import VentaPresencial
from repositories.entrega_repository import EntregaRepository

LIMITE = 100
FINAL_PEDIDO = ("ENTREGADO", "CANCELADO")
PEDIDO_LABEL = {"PENDIENTE": "Pendiente de confirmación", "PREPARANDO": "En preparación",
                "LISTO": "Listo para entregar", "ENTREGADO": "Entregado", "CANCELADO": "Cancelado"}


def listar_actividad(db, usuario_id, ahora=None):
    ahora = ahora or datetime.now(timezone.utc)
    reciente = ahora - timedelta(days=30)
    hoy = ahora.astimezone(ZoneInfo("America/Argentina/Buenos_Aires")).date()
    items, limitados = [], set()

    def agregar(area, clave, version, titulo, detalle, ruta, accion, contexto=None, seguimiento=False):
        items.append(dict(area=area, clave=clave, version=str(version), titulo=titulo,
                          detalle=detalle, ruta=ruta, accion=accion, contexto=contexto, seguimiento=seguimiento))

    def filas(query, area):
        result = db.execute(query.limit(LIMITE + 1)).all()
        if len(result) > LIMITE:
            limitados.add(area)
        return result[:LIMITE]

    propietario = select(UsuarioComercio.comercio_id).where(
        UsuarioComercio.usuario_id == usuario_id, UsuarioComercio.rol == "PROPIETARIO")
    pedidos = select(Pedido.id, Pedido.comercio_id, Pedido.estado, Entrega.estado.label("entrega")).outerjoin(
        Entrega, Entrega.pedido_id == Pedido.id).where(or_(Pedido.estado.notin_(FINAL_PEDIDO),
                                                            Pedido.fecha_creacion >= reciente)).order_by(
        Pedido.estado.in_(FINAL_PEDIDO), Pedido.id.desc())
    for p in filas(pedidos.where(Pedido.usuario_id == usuario_id), "pedidos"):
        agregar("pedidos", f"pedido:{p.id}", f"{p.estado}:{p.entrega}", f"Pedido #{p.id}",
                PEDIDO_LABEL.get(p.estado, p.estado.replace("_", " ").capitalize()) +
                (" · " + p.entrega.replace("_", " ").capitalize() if p.entrega else ""),
                f"/mis-pedidos/{p.id}", False, seguimiento=p.estado not in FINAL_PEDIDO)
    for p in filas(pedidos.where(Pedido.comercio_id.in_(propietario)), "comercio"):
        agregar("comercio", f"venta:{p.id}", f"{p.estado}:{p.entrega}", f"Pedido recibido #{p.id}",
                PEDIDO_LABEL.get(p.estado, p.estado.replace("_", " ").capitalize()) +
                (" · " + p.entrega.replace("_", " ").capitalize() if p.entrega else ""),
                f"/mis-comercios/{p.comercio_id}/pedidos/{p.id}", p.estado not in FINAL_PEDIDO, p.comercio_id)
    for v in filas(select(VentaPresencial.id, VentaPresencial.comercio_id, VentaPresencial.anulado_en).where(
        VentaPresencial.comercio_id.in_(propietario), VentaPresencial.creado_en >= reciente
    ).order_by(VentaPresencial.id.desc()), "comercio"):
        agregar("comercio", f"presencial:{v.id}", "anulada" if v.anulado_en else "registrada",
                f"Venta presencial #{v.id}", "Anulada" if v.anulado_en else "Registrada",
                f"/mis-comercios/{v.comercio_id}/ventas", False, v.comercio_id)

    # Same subscription and membership boundaries as the community services.
    miembros = select(UsuarioConsorcio.consorcio_id).where(UsuarioConsorcio.usuario_id == usuario_id,
        select(Suscripcion.id).where(Suscripcion.consorcio_id == UsuarioConsorcio.consorcio_id,
            Suscripcion.estado == "ACTIVA", Suscripcion.fecha_inicio <= ahora,
            Suscripcion.fecha_vencimiento > ahora).exists())
    admins = miembros.where(UsuarioConsorcio.rol == "ADMINISTRADOR")
    for c in filas(select(Comunicado.id, Comunicado.consorcio_id, Comunicado.importante).where(
        Comunicado.consorcio_id.in_(miembros), Comunicado.autor_id != usuario_id,
        ~select(LecturaComunicado.comunicado_id).where(LecturaComunicado.comunicado_id == Comunicado.id,
            LecturaComunicado.usuario_id == usuario_id).exists()).order_by(
                Comunicado.importante.desc(), Comunicado.id.desc()), "consorcio"):
        agregar("consorcio", f"comunicado:{c.id}", "nuevo", "Comunicado sin leer",
                "Aviso importante" if c.importante else "Nuevo aviso de tu comunidad",
                f"/consorcios/{c.consorcio_id}/comunicados", True, c.consorcio_id)
    for s in filas(select(SolicitudConsorcio.id, SolicitudConsorcio.consorcio_id,
        SolicitudConsorcio.estado, SolicitudConsorcio.actualizado_en,
        SolicitudConsorcio.consorcio_id.in_(admins).label("admin")).where(
        SolicitudConsorcio.consorcio_id.in_(miembros),
        or_(SolicitudConsorcio.consorcio_id.in_(admins), SolicitudConsorcio.usuario_id == usuario_id),
        or_(SolicitudConsorcio.estado != "RESUELTA", SolicitudConsorcio.actualizado_en >= reciente)
    ).order_by(SolicitudConsorcio.estado == "RESUELTA", SolicitudConsorcio.id.desc()), "consorcio"):
        agregar("consorcio", f"solicitud:{s.id}", f"{s.estado}:{s.actualizado_en}",
                f"Solicitud #{s.id}", s.estado.replace("_", " ").capitalize(),
                f"/consorcios/{s.consorcio_id}/solicitudes", s.admin and s.estado != "RESUELTA", s.consorcio_id)
    mi_unidad = select(UsuarioConsorcio.id).where(UsuarioConsorcio.usuario_id == usuario_id,
        UsuarioConsorcio.consorcio_id == Unidad.consorcio_id,
        UsuarioConsorcio.unidad_id == Unidad.id).exists()
    for e in filas(select(Expensa.id, Unidad.consorcio_id, Expensa.estado, Expensa.fecha_vencimiento,
            Expensa.fecha_pago).join(Unidad, Unidad.id == Expensa.unidad_id).where(
        Unidad.consorcio_id.in_(miembros), mi_unidad,
        or_(and_(Expensa.estado == "PENDIENTE", Expensa.monto > Expensa.monto_pagado),
            and_(Expensa.estado == "PAGADA", Expensa.fecha_pago >= reciente.date()))
    ).order_by(Expensa.estado != "PENDIENTE", Expensa.id.desc()), "consorcio"):
        estado = "Pagada" if e.estado == "PAGADA" else ("Vencida" if e.fecha_vencimiento and e.fecha_vencimiento < hoy else "Pendiente")
        agregar("consorcio", f"expensa:{e.id}", estado, f"Expensa #{e.id}", estado,
                f"/consorcios/{e.consorcio_id}/mis-expensas", e.estado == "PENDIENTE", e.consorcio_id)

    for e in filas(select(Expensa.id, Unidad.consorcio_id, Expensa.fecha_vencimiento).join(
        Unidad, Unidad.id == Expensa.unidad_id).where(Unidad.consorcio_id.in_(admins),
        Expensa.estado == "PENDIENTE", Expensa.monto > Expensa.monto_pagado,
        or_(Expensa.fecha_vencimiento.is_(None), Expensa.fecha_vencimiento < hoy)
    ).order_by(Expensa.id.desc()), "consorcio"):
        estado = "Vencida sin cobrar" if e.fecha_vencimiento else "Sin fecha de pago"
        agregar("consorcio", f"cobranza:{e.id}", estado, f"Expensa #{e.id}", estado,
                f"/consorcios/{e.consorcio_id}/cuentas-corrientes", True, e.consorcio_id)

    # Only currently eligible jobs, without mutating delivery state during polling.
    repartidor = db.execute(select(Repartidor.id, Repartidor.zona_id, Repartidor.disponibilidad).where(
        Repartidor.usuario_id == usuario_id, Repartidor.estado == "ACTIVO")).first()
    if repartidor:
        activa = EntregaRepository(db).buscar_activa_por_repartidor(repartidor.id)
        if activa:
            agregar("delivery", f"entrega:{activa.id}", activa.estado, "Tu entrega activa",
                    activa.estado.replace("_", " ").capitalize(), "/delivery", True)
        elif repartidor.disponibilidad == "DISPONIBLE" and db.scalar(select(Zona.id).where(
                Zona.id == repartidor.zona_id, Zona.estado == "ACTIVA")):
            for e in filas(select(Entrega.id, Entrega.fecha_publicacion).join(Pedido, Pedido.id == Entrega.pedido_id).where(
                Entrega.zona_id == repartidor.zona_id, Entrega.estado == "PENDIENTE",
                Entrega.repartidor_id.is_(None), Entrega.fecha_publicacion > ahora - timedelta(minutes=10),
                Pedido.usuario_id != usuario_id, Pedido.comercio_id.notin_(propietario),
                Pedido.estado.in_(("PREPARANDO", "LISTO"))).order_by(Entrega.id.desc()), "delivery"):
                agregar("delivery", f"oportunidad:{e.id}", e.fecha_publicacion, "Entrega disponible",
                        "Revisá la oportunidad antes de aceptar", "/delivery", True)
    if db.scalar(select(Usuario.id).where(Usuario.id == usuario_id, Usuario.estado == "ACTIVO", Usuario.rol_global == "SUPER_ADMIN")):
        for caso in filas(select(IncidenciaEntrega.id, IncidenciaEntrega.entrega_id).where(
            IncidenciaEntrega.estado == "ABIERTA").order_by(IncidenciaEntrega.id), "delivery"):
            agregar("delivery", f"incidencia-admin:{caso.id}", "ABIERTA", f"Incidencia #{caso.id}",
                    "Requiere revisión administrativa", f"/admin/delivery?entrega={caso.entrega_id}", True)
        for caso in filas(select(ReclamoPedido.id, ReclamoPedido.pedido_id, ReclamoPedido.estado).where(
            ReclamoPedido.estado != "RESUELTA").order_by(ReclamoPedido.id), "pedidos"):
            agregar("pedidos", f"reclamo-admin:{caso.id}", caso.estado, f"Reclamo #{caso.id}",
                    "Requiere atención de soporte", f"/admin/soporte?pedido={caso.pedido_id}", True)
    return {"usuario_id": usuario_id, "items": items, "limitados": sorted(limitados)}
