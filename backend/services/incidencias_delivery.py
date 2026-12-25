"""Administrative incident policy. Never manufacture delivery confirmation."""
from sqlalchemy import select, func
from sqlalchemy.orm import aliased
from models.incidencia_entrega import IncidenciaEntrega as I
from models.entrega import Entrega as E
from models.pedido import Pedido as P
from models.comercio import Comercio as C
from models.zona import Zona as Z

BLOQUEOS = {
    "BLOQUEADA_CODIGO_LLEGADA": ("CODIGO_LLEGADA_BLOQUEADO", "EN_COMERCIO", "llegada"),
    "BLOQUEADA_CODIGO_RETIRO": ("CODIGO_RETIRO_BLOQUEADO", "LLEGADA_CONFIRMADA", "retiro"),
    "BLOQUEADA_CODIGO_FINAL": ("CODIGO_FINAL_BLOQUEADO", "ESPERANDO_AL_CLIENTE", "final"),
    "BLOQUEADA_CODIGO_DEVOLUCION": ("CODIGO_DEVOLUCION_BLOQUEADO", "DEVOLUCION_EN_COMERCIO", "devolucion"),
}
TIPOS_OPERATIVOS = {v[0]: k for k, v in BLOQUEOS.items()} | {"DEVOLUCION_CON_PROBLEMA": "DEVOLUCION_CON_PROBLEMA"}
TIPOS_REPORTE = {"PROBLEMA_CON_PEDIDO", "PROBLEMA_CON_CLIENTE", "PROBLEMA_CON_COMERCIO", "OTRO",
                 "PRODUCTO_INCORRECTO", "PRODUCTO_DANADO", "PEDIDO_NO_RECIBIDO"}


def acciones_incidente(estado, tipo, estado_entrega):
    bloqueante = tipo in TIPOS_OPERATIVOS and TIPOS_OPERATIVOS[tipo] == estado_entrega
    if estado == "CERRADA":
        return ["REABRIR_BLOQUEO"] if bloqueante else []
    if estado != "ABIERTA":
        return []
    if bloqueante and estado_entrega in BLOQUEOS:
        return ["REGENERAR_CODIGO"]
    if bloqueante and estado_entrega == "DEVOLUCION_CON_PROBLEMA":
        return ["DEVOLUCION_OK", "DEVOLUCION_CON_PERDIDA"]
    return ["CERRAR_SIN_ACCION"]


def listar_casos(db, estado, pagina, limite, entrega_id=None):
    otra = aliased(I)
    hay_abierta = select(otra.id).where(otra.entrega_id == I.entrega_id,
        otra.tipo == I.tipo, otra.estado == "ABIERTA").exists()
    consulta = (select(I, E.estado, E.pedido_id, E.repartidor_id, C.nombre.label("comercio"), Z.nombre.label("zona"), hay_abierta)
        .join(E, E.id == I.entrega_id).join(P, P.id == E.pedido_id)
        .join(C, C.id == P.comercio_id).join(Z, Z.id == E.zona_id))
    if estado != "TODAS":
        consulta = consulta.where(I.estado == estado)
    if entrega_id is not None:
        consulta = consulta.where(I.entrega_id == entrega_id)
    total = db.scalar(select(func.count()).select_from(consulta.subquery()))
    filas = db.execute(consulta.order_by(I.fecha_creacion.desc(), I.id.desc())
                      .offset((pagina-1)*limite).limit(limite)).all()
    abiertos = db.scalar(select(func.count()).select_from(I).where(I.estado == "ABIERTA"))
    cerrados = db.scalar(select(func.count()).select_from(I).where(I.estado == "CERRADA"))
    return {"total": total, "pagina": pagina, "limite": limite, "abiertos": abiertos, "cerrados": cerrados,
            "items": [dict(id=i.id, entrega_id=i.entrega_id, usuario_id=i.usuario_id, tipo=i.tipo,
                           descripcion=i.descripcion, estado=i.estado, resolucion=i.resolucion,
                           fecha_creacion=i.fecha_creacion, fecha_resolucion=i.fecha_resolucion,
                           resuelto_por_id=i.resuelto_por_id, nota_resolucion=i.nota_resolucion,
                           estado_entrega=e, pedido_id=p, repartidor_id=r, comercio=c, zona=z,
                           acciones=[] if i.estado == "CERRADA" and abierta else acciones_incidente(i.estado, i.tipo, e))
                      for i,e,p,r,c,z,abierta in filas]}
