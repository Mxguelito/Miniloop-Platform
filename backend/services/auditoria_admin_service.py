"""Record only allowlisted action identifiers, in the caller's transaction."""
from datetime import UTC

from sqlalchemy import select

from models.auditoria_admin import AuditoriaAdmin as A
from models.usuario import Usuario
from models.usuario_consorcio import UsuarioConsorcio

ACCIONES_CONSORCIO = {
    "CONSORCIO_CREADO": "CONSORCIO",
    "CONSORCIO_ZONA_VINCULADA": "ZONA",
    "CONSORCIO_ZONA_DESVINCULADA": "ZONA",
    "INGRESO_MANUAL_REGISTRADO": "INGRESO",
    "GASTO_REGISTRADO": "GASTO",
    "PROYECTO_CREADO": "PROYECTO",
    "PROYECTO_ETAPA_MODIFICADA": "PROYECTO",
    "PROYECTO_GASTO_VINCULADO": "PROYECTO",
    "PROYECTO_GASTO_DESVINCULADO": "PROYECTO",
    "EXPENSA_PAGO_REGISTRADO": "EXPENSA",
    "COBRO_CAPITAL_REGISTRADO": "INGRESO",
    "COBRO_RECARGO_REGISTRADO": "INGRESO",
    "COMPROBANTE_CARGADO": "COMPROBANTE",
    "COMPROBANTE_APROBADO": "COMPROBANTE",
    "COMPROBANTE_RECHAZADO": "COMPROBANTE",
    "VENCIMIENTO_ASIGNADO": "EXPENSA",
    "RECARGO_APLICADO": "RECARGO",
    "RECARGO_ANULADO": "RECARGO",
    "INVITACION_CREADA": "INVITACION",
    "MIEMBRO_INCORPORADO": "USUARIO",
    "UNIDAD_ASIGNADA": "MEMBRESIA",
    "LIQUIDACION_GENERADA": "LIQUIDACION",
    "LIQUIDACION_CERRADA": "LIQUIDACION",
    "LIQUIDACION_ACLARADA": "LIQUIDACION",
    "DOCUMENTO_PUBLICADO": "DOCUMENTO",
    "DOCUMENTO_ELIMINADO": "DOCUMENTO",
    "PROPUESTA_PILOTO_ENVIADA": "PROPUESTA",
    "PROPUESTA_PILOTO_ACEPTADA": "PROPUESTA",
    "PROPUESTA_PILOTO_RECHAZADA": "PROPUESTA",
    "PROPUESTA_PILOTO_RETIRADA": "PROPUESTA",
}

ACCIONES = {
    **ACCIONES_CONSORCIO,
    "AUDITORIA_EXPORTADA": "AUDITORIA",
    "PEDIDO_CREADO": "PEDIDO",
    "VENTA_PRESENCIAL_CREADA": "VENTA_PRESENCIAL",
    "VENTA_PRESENCIAL_ANULADA": "VENTA_PRESENCIAL",
    "PEDIDO_PREPARANDO": "PEDIDO",
    "PEDIDO_LISTO": "PEDIDO",
    "PEDIDO_ENTREGADO": "PEDIDO",
    "PEDIDO_CANCELADO_CLIENTE": "PEDIDO",
    "PEDIDO_CANCELADO_COMERCIO": "PEDIDO",
    "COMERCIO_CREADO": "COMERCIO",
    "COMERCIO_FOTO_MODIFICADA": "COMERCIO",
    "COMERCIO_FOTO_ELIMINADA": "COMERCIO",
    "COMERCIO_PEDIDOS_PAUSADOS": "COMERCIO",
    "COMERCIO_PEDIDOS_REANUDADOS": "COMERCIO",
    "PRODUCTO_CREADO": "PRODUCTO",
    "PRODUCTO_FOTO_MODIFICADA": "PRODUCTO",
    "PRODUCTO_FOTO_ELIMINADA": "PRODUCTO",
    "PRODUCTO_ACTUALIZADO": "PRODUCTO",
    "PRODUCTO_DESACTIVADO": "PRODUCTO",
    "DELIVERY_PERFIL_CREADO": "REPARTIDOR",
    "DELIVERY_JORNADA_INICIADA": "REPARTIDOR",
    "DELIVERY_JORNADA_TERMINADA": "REPARTIDOR",
    "DELIVERY_ENTREGA_ASIGNADA": "ENTREGA",
    "DELIVERY_ENTREGA_EN_COMERCIO": "ENTREGA",
    "DELIVERY_ENTREGA_LLEGADA_CONFIRMADA": "ENTREGA",
    "DELIVERY_ENTREGA_RETIRADO": "ENTREGA",
    "DELIVERY_ENTREGA_EN_CAMINO": "ENTREGA",
    "DELIVERY_ENTREGA_ESPERANDO_AL_CLIENTE": "ENTREGA",
    "DELIVERY_ENTREGA_EN_DEVOLUCION": "ENTREGA",
    "DELIVERY_ENTREGA_DEVOLUCION_EN_COMERCIO": "ENTREGA",
    "DELIVERY_ENTREGA_ENTREGADO": "ENTREGA",
    "DELIVERY_ENTREGA_CANCELADA": "ENTREGA",
    "DELIVERY_ENTREGA_CONVERTIDA_A_RETIRO": "ENTREGA",
    "DELIVERY_ENTREGA_DEVOLUCION_CONFIRMADA": "ENTREGA",
    "DELIVERY_ENTREGA_DEVOLUCION_CON_PROBLEMA": "ENTREGA",
    "DELIVERY_ENTREGA_DEVUELTO": "ENTREGA",
    "DELIVERY_ENTREGA_PENDIENTE": "ENTREGA",
    "DELIVERY_ENTREGA_SIN_REPARTIDOR": "ENTREGA",
    "DELIVERY_ENTREGA_BLOQUEADA_CODIGO_LLEGADA": "ENTREGA",
    "DELIVERY_ENTREGA_BLOQUEADA_CODIGO_RETIRO": "ENTREGA",
    "DELIVERY_ENTREGA_BLOQUEADA_CODIGO_FINAL": "ENTREGA",
    "DELIVERY_ENTREGA_BLOQUEADA_CODIGO_DEVOLUCION": "ENTREGA",
    "DELIVERY_LLEGADA_EXTENDIDA": "ENTREGA",
    "DELIVERY_INCIDENCIA_REPORTADA": "INCIDENCIA",
    "ACCESO_CONFIRMADO": "USUARIO",
    "SESIONES_REVOCADAS": "USUARIO",
    "USUARIO_NOMBRE_MODIFICADO": "USUARIO",
    "USUARIO_EMAIL_MODIFICADO": "USUARIO",
    "USUARIO_AVATAR_MODIFICADO": "USUARIO",
    "USUARIO_AVATAR_ELIMINADO": "USUARIO",
    "ZONA_CREAR": "ZONA",
    "LEGAL_CONSULTAR": "SOLICITUD_LEGAL",
    "LEGAL_EN_REVISION": "SOLICITUD_LEGAL",
    "LEGAL_CERRADA": "SOLICITUD_LEGAL",
    "SOPORTE_REVISAR": "RECLAMO",
    "SOPORTE_RESOLVER": "RECLAMO",
    "DELIVERY_REABRIR_BLOQUEO": "INCIDENCIA",
    "DELIVERY_CODIGO_REGENERADO": "INCIDENCIA",
    "DELIVERY_DEVOLUCION_OK": "INCIDENCIA",
    "DELIVERY_DEVOLUCION_CON_PERDIDA": "INCIDENCIA",
    "DELIVERY_CERRAR_SIN_ACCION": "INCIDENCIA",
}


def roles_observados(db, actor_id: int, consorcio_id: int | None = None):
    """Read only roles in the current transaction, not names or credentials.

    A membership created earlier in the transaction is already flushed by the
    corresponding domain repository. Ambiguous membership roles are unknown.
    """
    if consorcio_id is None:
        global_ = db.scalar(select(Usuario.rol_global).where(Usuario.id == actor_id))
        local = None
    else:
        v = UsuarioConsorcio
        filas = db.execute(
            select(Usuario.rol_global, v.rol)
            .outerjoin(v, (v.usuario_id == Usuario.id) & (v.consorcio_id == consorcio_id))
            .where(Usuario.id == actor_id).distinct().limit(2)
        ).all()
        global_ = filas[0][0] if filas else None
        local = filas[0][1] if len(filas) == 1 else None
    return {
        "actor_rol_global_evento": global_ if global_ in ("USUARIO", "SUPER_ADMIN") else None,
        "actor_rol_consorcio_evento": local if local in ("ADMINISTRADOR", "MIEMBRO") else None,
    }


def registrar_accion_admin(db, actor_id: int, accion: str, objeto_id: int):
    if actor_id <= 0 or objeto_id <= 0:
        raise ValueError("Identificadores de auditoría inválidos")
    if accion in ACCIONES_CONSORCIO:
        raise ValueError("La acción requiere un consorcio")
    objeto_tipo = ACCIONES[accion]
    db.add(A(actor_id=actor_id, accion=accion, objeto_tipo=objeto_tipo, objeto_id=objeto_id,
             **roles_observados(db, actor_id)))


def registrar_accion_consorcio(db, actor_id, accion, objeto_id, consorcio_id):
    if actor_id <= 0 or objeto_id <= 0 or consorcio_id <= 0:
        raise ValueError("Identificadores de auditoría inválidos")
    objeto_tipo = ACCIONES_CONSORCIO[accion]
    db.add(A(actor_id=actor_id, accion=accion, objeto_tipo=objeto_tipo,
             objeto_id=objeto_id, consorcio_id=consorcio_id,
             **roles_observados(db, actor_id, consorcio_id)))


def consultar_auditoria(db, limite: int, antes_de: int | None, accion: str | None,
                       consorcio_id: int | None = None, actor_id: int | None = None, *, identidad_actual: bool = False, rol_evento: str | None = None, objeto_tipo: str | None = None, objeto_id: int | None = None):
    q = select(A)
    if consorcio_id is not None:
        q = q.where(A.consorcio_id == consorcio_id, A.accion.in_(ACCIONES_CONSORCIO))
    if actor_id is not None:
        q = q.where(A.actor_id == actor_id)
    if rol_evento is not None:
        if not identidad_actual:
            raise ValueError("Filtro global no disponible")
        q = q.where(A.actor_rol_global_evento.is_(None) if rol_evento == "SIN_REGISTRO" else A.actor_rol_global_evento == rol_evento)
    if objeto_tipo is not None:
        q = q.where(A.objeto_tipo == objeto_tipo)
    if objeto_id is not None:
        q = q.where(A.objeto_id == objeto_id)
    if antes_de is not None:
        q = q.where(A.id < antes_de)
    if accion:
        q = q.where(A.accion == accion)
    filas = list(db.scalars(q.order_by(A.id.desc()).limit(limite + 1)))
    pagina = filas[:limite]
    actores = {}
    if identidad_actual and pagina:
        actores = {u.id: (u.nombre, u.rol_global) for u in db.execute(
            select(Usuario.id, Usuario.nombre, Usuario.rol_global).where(
                Usuario.id.in_({r.actor_id for r in pagina}))) }
    return {
        "items": [
            dict(id=r.id, actor_id=r.actor_id, accion=r.accion, objeto_tipo=r.objeto_tipo,
                 objeto_id=r.objeto_id, consorcio_id=r.consorcio_id,
                 actor_rol_consorcio_evento=r.actor_rol_consorcio_evento, creado_en=r.creado_en.replace(tzinfo=UTC)
                 if r.creado_en.tzinfo is None else r.creado_en,
                 **({"actor_rol_global_evento": r.actor_rol_global_evento,
                     "actor_nombre_actual": actores.get(r.actor_id, (None, None))[0],
                     "actor_rol_global_actual": actores.get(r.actor_id, (None, None))[1]}
                    if identidad_actual else {}))
            for r in pagina
        ],
        "siguiente": pagina[-1].id if len(filas) > limite else None,
    }



def exportar_eventos(db, actor_id: int, ids: list[int]):
    from datetime import datetime
    from hashlib import sha256
    import json

    if not 1 <= len(ids) <= 100 or len(set(ids)) != len(ids) or min(ids) <= 0:
        raise ValueError("Selección inválida")
    filas = list(db.scalars(select(A).where(A.id.in_(ids)).order_by(A.id.desc())))
    if len(filas) != len(ids):
        raise ValueError("Selección incompleta")
    eventos = [dict(id=r.id, actor_id=r.actor_id, accion=r.accion, objeto_tipo=r.objeto_tipo,
                    objeto_id=r.objeto_id, consorcio_id=r.consorcio_id,
                    actor_rol_global_evento=r.actor_rol_global_evento,
                    actor_rol_consorcio_evento=r.actor_rol_consorcio_evento,
                    creado_en=(r.creado_en.replace(tzinfo=UTC) if r.creado_en.tzinfo is None else r.creado_en).isoformat())
               for r in filas]
    contenido = json.dumps(dict(version=1, exportado_en=datetime.now(UTC).isoformat(),
                                eventos=eventos), sort_keys=True, separators=(",", ":"), ensure_ascii=True)
    registrar_accion_admin(db, actor_id, "AUDITORIA_EXPORTADA", filas[0].id)
    db.commit()
    return dict(contenido=contenido, sha256=sha256(contenido.encode("utf-8")).hexdigest())
