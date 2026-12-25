"""Read-only attention queue; explicit review thresholds, never auto-cancel."""
from datetime import UTC, datetime, timedelta
from sqlalchemy import and_, func, literal, or_, select
from models.pedido import Pedido as P
from models.entrega import Entrega as E
from models.comercio import Comercio as C
from models.zona import Zona as Z
from models.producto import Producto as Producto
from models.repartidor import Repartidor as R
from models.usuario import Usuario as U
from models.incidencia_entrega import IncidenciaEntrega as I
from models.reclamo_pedido import ReclamoPedido as S
from services.periodo_admin import ARGENTINA, filtros_mes

CRITERIOS = {
    "CONFIRMACION": ("Pedidos sin confirmar", "Pendiente desde hace 10 minutos o más."),
    "PEDIDO_ANTIGUO": ("Pedidos abiertos antiguos", "En preparación o listos, creados hace 60 minutos o más. No mide la duración de la etapa."),
    "SIN_REPARTIDOR": ("Búsqueda de repartidor agotada", "Publicación sin asignar desde hace 10 minutos o estado sin repartidor."),
    "LLEGADA_COMERCIO": ("Llegada al comercio demorada", "Asignación de 15 minutos o 30 con extensión, sin llegada registrada."),
    "ESPERA_CLIENTE": ("Espera del cliente prolongada", "10 minutos o más desde la llegada al destino, sin cierre."),
    "RECLAMO_ANTIGUO": ("Reclamos de larga espera", "Abiertos o en revisión desde hace 24 horas o más."),
    "INCIDENCIAS": ("Incidencias Delivery abiertas", "Casos operativos abiertos, independientemente de su antigüedad."),
    "COMERCIO_SIN_ZONA": ("Comercios sin zona activa", "Comercio activo con zona inexistente o inactiva."),
    "COMERCIO_SIN_CATALOGO": ("Comercios sin productos disponibles", "Comercio activo que recibe pedidos, sin productos activos con stock."),
}
TIPOS = tuple(CRITERIOS)
PEDIDOS_ACTIVOS = ("PENDIENTE", "PREPARANDO", "LISTO")


def _utc(d):
    return d if d is None or d.tzinfo else d.replace(tzinfo=UTC)


def _consultas(ahora):
    minuto=lambda n: ahora-timedelta(minutes=n)
    # The current commerce zone applies to order/pickup/support; delivery retains its own historical zone.
    def pedidos():
        return select(P.id.label("id"), P.id.label("pedido_id"), C.id.label("comercio_id"),
            C.nombre.label("comercio"), C.zona_id.label("zona_id"), Z.nombre.label("zona"),
            P.estado.label("estado"), P.fecha_creacion.label("desde"), literal(None).label("detalle")
        ).select_from(P).join(C, C.id==P.comercio_id).outerjoin(Z,Z.id==C.zona_id)
    def entregas(desde):
        return select(E.id.label("id"),P.id.label("pedido_id"),C.id.label("comercio_id"),C.nombre.label("comercio"),
            E.zona_id.label("zona_id"),Z.nombre.label("zona"),E.estado.label("estado"),desde.label("desde"),
            literal(None).label("detalle")).select_from(E).join(P,P.id==E.pedido_id).join(C,C.id==P.comercio_id).join(Z,Z.id==E.zona_id)
    def comercios():
        return select(C.id.label("id"),literal(None).label("pedido_id"),C.id.label("comercio_id"),C.nombre.label("comercio"),
            C.zona_id.label("zona_id"),Z.nombre.label("zona"),C.disponibilidad_pedidos.label("estado"),literal(None).label("desde"),
            literal(None).label("detalle")).select_from(C).outerjoin(Z,Z.id==C.zona_id).where(C.estado=="ACTIVO")
    return {
        "CONFIRMACION":pedidos().where(P.estado=="PENDIENTE",P.fecha_creacion<=minuto(10)),
        "PEDIDO_ANTIGUO":pedidos().where(P.estado.in_(("PREPARANDO","LISTO")),P.fecha_creacion<=minuto(60)),
        "SIN_REPARTIDOR":entregas(E.fecha_publicacion).where(P.estado.in_(("PREPARANDO","LISTO")),E.repartidor_id.is_(None),
            or_(E.estado=="SIN_REPARTIDOR",and_(E.estado=="PENDIENTE",E.fecha_publicacion<=minuto(10)))),
        "LLEGADA_COMERCIO":entregas(E.fecha_asignacion).where(P.estado.in_(("PREPARANDO","LISTO")),E.estado=="ASIGNADA",
            E.fecha_llegada_comercio.is_(None),or_(and_(E.extension_llegada_usada==0,E.fecha_asignacion<=minuto(15)),
            and_(E.extension_llegada_usada!=0,E.fecha_asignacion<=minuto(30)))),
        "ESPERA_CLIENTE":entregas(E.fecha_llegada_cliente).where(P.estado.in_(("PREPARANDO","LISTO")),
            E.estado=="ESPERANDO_AL_CLIENTE",E.fecha_llegada_cliente<=minuto(10)),
        "RECLAMO_ANTIGUO":select(S.id.label("id"),P.id.label("pedido_id"),C.id.label("comercio_id"),C.nombre.label("comercio"),
            C.zona_id.label("zona_id"),Z.nombre.label("zona"),S.estado.label("estado"),S.creado_en.label("desde"),
            S.motivo.label("detalle")).select_from(S).join(P,P.id==S.pedido_id).join(C,C.id==P.comercio_id).outerjoin(Z,Z.id==C.zona_id)
            .where(S.estado!="RESUELTA",S.creado_en<=minuto(1440)),
        "INCIDENCIAS":select(I.id.label("id"),P.id.label("pedido_id"),C.id.label("comercio_id"),C.nombre.label("comercio"),
            E.zona_id.label("zona_id"),Z.nombre.label("zona"),I.estado.label("estado"),I.fecha_creacion.label("desde"),
            I.tipo.label("detalle"), E.id.label("entrega_id")).select_from(I).join(E,E.id==I.entrega_id).join(P,P.id==E.pedido_id)
            .join(C,C.id==P.comercio_id).join(Z,Z.id==E.zona_id).where(I.estado=="ABIERTA"),
        "COMERCIO_SIN_ZONA":comercios().where(or_(Z.id.is_(None),Z.estado!="ACTIVA")),
        "COMERCIO_SIN_CATALOGO":comercios().where(C.disponibilidad_pedidos=="RECIBIENDO_PEDIDOS",
            ~select(Producto.id).where(Producto.comercio_id==C.id,Producto.estado=="ACTIVO",Producto.stock>0).exists()),
    }


def _filtrar(q,zona_id):
    base=q.subquery()
    return select(base).where(base.c.zona_id==zona_id) if zona_id is not None else select(base)


def consultar_operaciones(db,tipo,pagina,limite,zona_id=None,ahora=None):
    ahora=ahora or datetime.now(UTC)
    consultas=_consultas(ahora)
    conteos={k:db.scalar(select(func.count()).select_from(_filtrar(q,zona_id).subquery())) or 0 for k,q in consultas.items()}
    q=_filtrar(consultas[tipo],zona_id)
    base=q.subquery()
    filas=db.execute(select(base).order_by(base.c.desde.asc().nulls_last(),base.c.id)
                     .offset((pagina-1)*limite).limit(limite)).mappings()
    items=[]
    for fila in filas:
        r=dict(fila);desde=_utc(r["desde"])
        r["minutos"]=max(0,int((ahora-desde).total_seconds()//60)) if desde else None
        r["desde"]=desde
        items.append(r)
    return {"actualizado_en":ahora,"tipo":tipo,"total":conteos[tipo],"pagina":pagina,"limite":limite,
        "categorias":[{"tipo":k,"titulo":v[0],"criterio":v[1],"cantidad":conteos[k]} for k,v in CRITERIOS.items()],
        "items":items}


def resumen_calidad(db,ahora=None):
    ahora=ahora or datetime.now(UTC)
    mes=ahora.astimezone(ARGENTINA).strftime("%Y-%m")
    cohorte=select(P.id).where(*filtros_mes(P.fecha_creacion,mes),P.fecha_creacion<=ahora)
    total=db.scalar(select(func.count()).select_from(cohorte.subquery())) or 0
    por_estado=dict(db.execute(select(P.estado,func.count()).where(P.id.in_(cohorte)).group_by(P.estado)).all())
    reclamados=db.scalar(select(func.count(func.distinct(S.pedido_id))).where(S.pedido_id.in_(cohorte),S.creado_en<=ahora)) or 0
    motivos=db.execute(select(S.motivo,func.count()).where(*filtros_mes(S.creado_en,mes),S.creado_en<=ahora)
                       .group_by(S.motivo).order_by(func.count().desc(),S.motivo)).all()
    zonas=db.execute(select(Z.id,Z.nombre,Z.estado).order_by(Z.nombre,Z.id)).all()
    disponibles=dict(db.execute(select(R.zona_id,func.count(R.id)).join(U,U.id==R.usuario_id).where(
        R.estado=="ACTIVO",U.estado=="ACTIVO",R.disponibilidad=="DISPONIBLE").group_by(R.zona_id)).all())
    abiertas=dict(db.execute(select(E.zona_id,func.count(E.id)).join(P,P.id==E.pedido_id).where(
        P.estado.in_(("PREPARANDO","LISTO")),E.estado=="PENDIENTE",E.repartidor_id.is_(None),
        E.fecha_publicacion>ahora-timedelta(minutes=10),E.fecha_publicacion<=ahora).group_by(E.zona_id)).all())
    vencidas=dict(db.execute(select(E.zona_id,func.count(E.id)).join(P,P.id==E.pedido_id).where(
        P.estado.in_(("PREPARANDO","LISTO")),E.repartidor_id.is_(None),
        or_(E.estado=="SIN_REPARTIDOR",and_(E.estado=="PENDIENTE",E.fecha_publicacion<=ahora-timedelta(minutes=10))))
        .group_by(E.zona_id)).all())
    return {"actualizado_en":ahora,"mes":mes,"pedidos":total,"entregados":por_estado.get("ENTREGADO",0),
        "cancelados":por_estado.get("CANCELADO",0),"pedidos_con_reclamo":reclamados,
        "motivos":[{"motivo":m,"cantidad":n} for m,n in motivos],
        "zonas":[{"id":z.id,"nombre":z.nombre,"estado":z.estado,"disponibles":disponibles.get(z.id,0) if z.estado=="ACTIVA" else 0,
                  "buscando":abiertas.get(z.id,0),"sin_repartidor":vencidas.get(z.id,0)} for z in zonas]}
