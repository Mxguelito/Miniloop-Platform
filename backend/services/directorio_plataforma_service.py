"""Read-only administration registers with explicit field allowlists."""
from datetime import UTC, datetime, timedelta
from decimal import Decimal

from sqlalchemy import String, and_, case, cast, func, or_, select

from models.usuario import Usuario
from models.consorcio import Consorcio
from models.unidad import Unidad
from models.usuario_consorcio import UsuarioConsorcio
from models.usuario_comercio import UsuarioComercio
from models.comercio import Comercio
from models.producto import Producto
from models.zona import Zona
from models.zona_comercial_consorcio import ZonaComercialConsorcio
from models.repartidor import Repartidor
from models.pedido import Pedido
from models.entrega import Entrega
from models.incidencia_entrega import IncidenciaEntrega
from models.suscripcion import Suscripcion
from models.plan import Plan
from models.cobro_suscripcion import CobroSuscripcion
from services.periodo_admin import filtros_mes, limites_mes


def _cantidad(modelo, *condiciones):
    return select(func.count()).select_from(modelo).where(*condiciones).scalar_subquery()


def consultar_directorio(db, area, mes=None, estado=None, q="", pagina=1, limite=25, ahora=None, registro_id=None, perfil=None, zona_id=None, sin_zona_activa=False):
    ahora = ahora or datetime.now(UTC)
    limites_mes(mes)  # validate even on current-state views
    vigencia = case(
        (Suscripcion.estado != "ACTIVA", Suscripcion.estado),
        (Suscripcion.fecha_inicio > ahora, "PROGRAMADA"),
        (Suscripcion.fecha_vencimiento <= ahora, "VENCIDA"),
        (Suscripcion.fecha_vencimiento <= ahora + timedelta(days=7), "POR_VENCER"),
        else_="VIGENTE",
    )
    if area == "usuarios":
        modelo, situacion = Usuario, Usuario.estado
        consulta = select(Usuario.id, Usuario.nombre, Usuario.estado, Usuario.rol_global)
        busqueda = [Usuario.nombre]
        if perfil:
            consorcio = select(UsuarioConsorcio.id).where(UsuarioConsorcio.usuario_id == Usuario.id).exists()
            comercio = select(UsuarioComercio.id).where(UsuarioComercio.usuario_id == Usuario.id).exists()
            delivery = select(Repartidor.id).where(Repartidor.usuario_id == Usuario.id).exists()
            filtros = {"SUPER_ADMIN": Usuario.rol_global == "SUPER_ADMIN",
                       "CONSORCIO": consorcio, "COMERCIO": comercio, "DELIVERY": delivery,
                       "SIN_VINCULOS": and_(Usuario.rol_global == "USUARIO", ~consorcio, ~comercio, ~delivery)}
            consulta = consulta.where(filtros[perfil])
    elif area == "consorcios":
        modelo, situacion = Consorcio, Consorcio.estado
        consulta = select(Consorcio.id, Consorcio.nombre, Consorcio.estado,
            _cantidad(Unidad, Unidad.consorcio_id == Consorcio.id).label("unidades"),
            _cantidad(UsuarioConsorcio, UsuarioConsorcio.consorcio_id == Consorcio.id).label("vinculos"),
            _cantidad(Suscripcion, Suscripcion.consorcio_id == Consorcio.id,
                Suscripcion.estado == "ACTIVA", Suscripcion.fecha_inicio <= ahora,
                Suscripcion.fecha_vencimiento > ahora).label("suscripciones_vigentes"))
        busqueda = [Consorcio.nombre]
        if zona_id is not None:
            consulta = consulta.where(select(ZonaComercialConsorcio.consorcio_id).where(
                ZonaComercialConsorcio.consorcio_id == Consorcio.id,
                ZonaComercialConsorcio.zona_id == zona_id).exists())
        if sin_zona_activa:
            consulta = consulta.where(~select(ZonaComercialConsorcio.consorcio_id)
                .join(Zona, Zona.id == ZonaComercialConsorcio.zona_id)
                .where(ZonaComercialConsorcio.consorcio_id == Consorcio.id, Zona.estado == "ACTIVA").exists())
    elif area == "comercios":
        modelo = Comercio
        situacion = case((Comercio.estado != "ACTIVO", Comercio.estado),
            (or_(Zona.id.is_(None), Zona.estado != "ACTIVA"), "SIN_ZONA_ACTIVA"),
            else_=Comercio.disponibilidad_pedidos)
        consulta = select(Comercio.id, Comercio.nombre, Comercio.categoria, situacion.label("estado"),
            Zona.nombre.label("zona"), _cantidad(Producto, Producto.comercio_id == Comercio.id,
                Producto.estado == "ACTIVO").label("productos_activos"),
            _cantidad(Producto, Producto.comercio_id == Comercio.id, Producto.estado == "ACTIVO",
                Producto.stock <= 0).label("sin_stock")).select_from(Comercio).outerjoin(Zona, Zona.id == Comercio.zona_id)
        busqueda = [Comercio.nombre, Comercio.categoria, Zona.nombre]
    elif area == "repartidores":
        modelo = Repartidor
        situacion = case((Usuario.estado != "ACTIVO", "CUENTA_INACTIVA"), else_=Repartidor.estado)
        consulta = select(Repartidor.id, Usuario.nombre, situacion.label("estado"), Zona.nombre.label("zona"),
            Repartidor.transporte, Repartidor.disponibilidad).select_from(Repartidor).join(
                Usuario, Usuario.id == Repartidor.usuario_id).join(Zona, Zona.id == Repartidor.zona_id)
        busqueda = [Usuario.nombre, Zona.nombre]
    elif area == "pedidos":
        modelo, situacion = Pedido, Pedido.estado
        consulta = select(Pedido.id, Comercio.nombre.label("comercio"), Pedido.estado, Pedido.tipo_entrega,
            Pedido.total, Pedido.fecha_creacion).select_from(Pedido).join(Comercio, Comercio.id == Pedido.comercio_id).where(
                *filtros_mes(Pedido.fecha_creacion, mes))
        busqueda = [Comercio.nombre]
    elif area == "entregas":
        modelo = Entrega
        situacion = case((and_(Entrega.repartidor_id.is_(None),
            Entrega.estado.in_(["PENDIENTE", "SIN_REPARTIDOR"])), "SIN_ASIGNAR"), else_=Entrega.estado)
        consulta = select(Entrega.id, Entrega.pedido_id, situacion.label("estado"), Entrega.estado.label("estado_registrado"), Zona.nombre.label("zona"),
            Entrega.repartidor_id, Entrega.fecha_creacion, Entrega.fecha_entregado,
            Entrega.costo_delivery, Entrega.ganancia_repartidor).select_from(Entrega).join(
                Zona, Zona.id == Entrega.zona_id).where(*filtros_mes(Entrega.fecha_creacion, mes))
        busqueda = [Zona.nombre, cast(Entrega.pedido_id, String)]
    elif area == "suscripciones":
        modelo, situacion = Suscripcion, vigencia
        consulta = select(Suscripcion.id, Consorcio.nombre.label("consorcio"), Plan.nombre.label("plan"),
            vigencia.label("estado"), Suscripcion.estado.label("estado_registrado"), Suscripcion.precio_contratado,
            Suscripcion.moneda, Suscripcion.fecha_inicio, Suscripcion.fecha_vencimiento,
            Suscripcion.renovacion_automatica).select_from(Suscripcion).join(
                Consorcio, Consorcio.id == Suscripcion.consorcio_id).join(Plan, Plan.id == Suscripcion.plan_id)
        busqueda = [Consorcio.nombre, Plan.nombre]
    else:  # cobros, not balances or receipts for third parties
        modelo, situacion = CobroSuscripcion, None
        consulta = select(CobroSuscripcion.id, Consorcio.nombre.label("consorcio"), CobroSuscripcion.suscripcion_id,
            CobroSuscripcion.monto, CobroSuscripcion.moneda, CobroSuscripcion.fecha_aprobacion).select_from(
                CobroSuscripcion).join(Suscripcion, Suscripcion.id == CobroSuscripcion.suscripcion_id).join(
                Consorcio, Consorcio.id == Suscripcion.consorcio_id).where(*filtros_mes(CobroSuscripcion.fecha_aprobacion, mes))
        busqueda = [Consorcio.nombre, CobroSuscripcion.moneda]
    if registro_id is not None:
        consulta = consulta.where(modelo.id == registro_id)
    if q.strip():
        consulta = consulta.where(or_(*(c.icontains(q.strip(), autoescape=True) for c in busqueda),
                                      cast(modelo.id, String) == q.strip()))
    base = consulta.subquery()
    estados = [] if situacion is None else [
        {"estado": e, "cantidad": n} for e, n in db.execute(
            select(base.c.estado, func.count()).group_by(base.c.estado).order_by(base.c.estado)
        )
    ]
    if estado and situacion is not None:
        consulta = consulta.where(situacion == estado)
    # Reuse the grouped counts instead of scanning the same filtered set twice.
    total = (sum(e["cantidad"] for e in estados if not estado or e["estado"] == estado)
             if situacion is not None else db.scalar(select(func.count()).select_from(consulta.subquery())) or 0)
    filas = db.execute(consulta.order_by(modelo.id.desc()).offset((pagina - 1) * limite).limit(limite)).mappings()
    registros = [{k: str(v) if isinstance(v, Decimal) else v for k, v in fila.items()} for fila in filas]
    if area == "consorcios" and registros:
        ids = [r["id"] for r in registros]
        administradores = dict(db.execute(
            select(UsuarioConsorcio.consorcio_id, func.count(func.distinct(UsuarioConsorcio.usuario_id)))
            .where(UsuarioConsorcio.consorcio_id.in_(ids), UsuarioConsorcio.rol == "ADMINISTRADOR")
            .group_by(UsuarioConsorcio.consorcio_id)).all())
        zonas = {cid: (zid, nombre, estado) for cid, zid, nombre, estado in db.execute(
            select(ZonaComercialConsorcio.consorcio_id, Zona.id, Zona.nombre, Zona.estado)
            .join(Zona, Zona.id == ZonaComercialConsorcio.zona_id)
            .where(ZonaComercialConsorcio.consorcio_id.in_(ids)))}
        planes = {}
        for cid, sid, nombre, vencimiento, estado_plan in db.execute(
            select(Suscripcion.consorcio_id, Suscripcion.id, Plan.nombre,
                   Suscripcion.fecha_vencimiento, vigencia)
            .join(Plan, Plan.id == Suscripcion.plan_id)
            .where(Suscripcion.consorcio_id.in_(ids), Suscripcion.estado == "ACTIVA",
                   Suscripcion.fecha_inicio <= ahora, Suscripcion.fecha_vencimiento > ahora)
            .order_by(Suscripcion.id.desc())):
            planes.setdefault(cid, (sid, nombre, vencimiento, estado_plan))
        for r in registros:
            r["zona_id"], r["zona"], r["zona_estado"] = zonas.get(r["id"], (None, None, None))
            r["administradores_vinculados"] = administradores.get(r["id"], 0)
            # Do not pick a single plan when the current count is ambiguous.
            plan = planes.get(r["id"]) if r["suscripciones_vigentes"] == 1 else None
            r["suscripcion_id"], r["plan_vigente"], r["fecha_vencimiento_plan"], r["vigencia_plan"] = (
                plan if plan else (None, None, None, None))
            if r["fecha_vencimiento_plan"] is not None and r["fecha_vencimiento_plan"].tzinfo is None:
                r["fecha_vencimiento_plan"] = r["fecha_vencimiento_plan"].replace(tzinfo=UTC)
    if area == "usuarios" and registros:
        ids = [r["id"] for r in registros]
        # Page-bounded queries; do not load individual membership rows or personal data.
        for tabla, campo in ((UsuarioConsorcio, "roles_consorcio"), (UsuarioComercio, "roles_comercio")):
            roles = {}
            for uid, rol in db.execute(select(tabla.usuario_id, tabla.rol).where(tabla.usuario_id.in_(ids)).distinct()):
                roles.setdefault(uid, set()).add(rol)
            for r in registros:
                r[campo] = ", ".join(sorted(roles.get(r["id"], ())))
        repartidores = set(db.scalars(select(Repartidor.usuario_id).where(Repartidor.usuario_id.in_(ids))))
        for r in registros:
            r["perfil_repartidor"] = r["id"] in repartidores
    return {"total": total, "pagina": pagina, "limite": limite, "estados": estados, "registros": registros}


def resumen_periodo(db, mes):
    pedidos = filtros_mes(Pedido.fecha_creacion, mes)
    entregas = filtros_mes(Entrega.fecha_creacion, mes)
    cobros = filtros_mes(CobroSuscripcion.fecha_aprobacion, mes)
    estados = dict(db.execute(select(Pedido.estado, func.count()).where(*pedidos).group_by(Pedido.estado)).all())
    entregados = estados.get("ENTREGADO", 0)
    total = sum(estados.values())
    importe = db.scalar(select(func.sum(Pedido.total)).where(*pedidos, Pedido.estado == "ENTREGADO"))
    estados_entregas = dict(db.execute(select(Entrega.estado, func.count()).where(*entregas).group_by(Entrega.estado)).all())
    monedas = db.execute(select(CobroSuscripcion.moneda, func.count(), func.sum(CobroSuscripcion.monto))
        .where(*cobros).group_by(CobroSuscripcion.moneda).order_by(CobroSuscripcion.moneda)).all()
    return {"mes": mes, "pedidos": total, "entregados": entregados,
        "cancelados": estados.get("CANCELADO", 0), "importe_pedidos_entregados": str(importe or 0),
        "ticket_entregado": str((importe / entregados).quantize(Decimal("0.01"))) if entregados else None,
        "estados_pedidos": estados, "estados_entregas": estados_entregas,
        "incidencias_creadas": db.scalar(select(func.count()).select_from(IncidenciaEntrega).where(
            *filtros_mes(IncidenciaEntrega.fecha_creacion, mes))) or 0,
        "cobros": [{"moneda": m, "cantidad": n, "importe": str(i)} for m,n,i in monedas]}
