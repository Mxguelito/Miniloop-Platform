"""Record only allowlisted action identifiers, in the caller's transaction."""
from datetime import UTC

from sqlalchemy import select

from models.auditoria_admin import AuditoriaAdmin as A

ACCIONES = {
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


def registrar_accion_admin(db, actor_id: int, accion: str, objeto_id: int):
    if actor_id <= 0 or objeto_id <= 0:
        raise ValueError("Identificadores de auditoría inválidos")
    db.add(A(actor_id=actor_id, accion=accion, objeto_tipo=ACCIONES[accion], objeto_id=objeto_id))


def consultar_auditoria(db, limite: int, antes_de: int | None, accion: str | None):
    q = select(A)
    if antes_de is not None:
        q = q.where(A.id < antes_de)
    if accion:
        q = q.where(A.accion == accion)
    filas = list(db.scalars(q.order_by(A.id.desc()).limit(limite + 1)))
    pagina = filas[:limite]
    return {
        "items": [
            dict(id=r.id, actor_id=r.actor_id, accion=r.accion, objeto_tipo=r.objeto_tipo,
                 objeto_id=r.objeto_id, creado_en=r.creado_en.replace(tzinfo=UTC)
                 if r.creado_en.tzinfo is None else r.creado_en)
            for r in pagina
        ],
        "siguiente": pagina[-1].id if len(filas) > limite else None,
    }
