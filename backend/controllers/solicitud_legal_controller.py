"""Non-production pilot. No public lookup or automatic legal resolution."""
from datetime import UTC, datetime
from uuid import uuid4

from fastapi import APIRouter, Depends, HTTPException, Query, Response
from sqlalchemy import select, update
from sqlalchemy.orm import Session

from core.config import obtener_configuracion
from database import get_db
from dependencies.auth_dependency import get_current_super_admin
from models.solicitud_legal import SolicitudLegal
from models.usuario import Usuario
from schemas.solicitud_legal import (
    EstadoSolicitud, SolicitudLegalCambio, SolicitudLegalCreate, TRANSICIONES,
)
from services.auditoria_admin_service import registrar_accion_admin


def piloto_habilitado():
    config = obtener_configuracion()
    if config.es_produccion or not config.enable_legal_request_pilot:
        raise HTTPException(404, "Canal de prueba no disponible")


router = APIRouter(tags=["Solicitudes legales de prueba"], dependencies=[Depends(piloto_habilitado)])


def fecha(value: datetime) -> datetime:
    return value if value.tzinfo else value.replace(tzinfo=UTC)


def resumen(fila: SolicitudLegal):
    return {
        "id": fila.id, "referencia": fila.referencia, "tipo": fila.tipo,
        "estado": fila.estado, "creado_en": fecha(fila.creado_en),
        "actualizado_en": fecha(fila.actualizado_en),
    }


@router.get("/legal/solicitudes/disponibilidad")
def disponibilidad(response: Response):
    response.headers["Cache-Control"] = "private, no-store"
    return {"piloto": True}


@router.post("/legal/solicitudes", status_code=201)
def crear(datos: SolicitudLegalCreate, response: Response, db: Session = Depends(get_db)):
    response.headers["Cache-Control"] = "private, no-store"
    fila = SolicitudLegal(referencia=str(uuid4()), tipo=datos.tipo.value,
                          contacto=datos.contacto, detalle=datos.detalle)
    db.add(fila)
    db.commit()
    db.refresh(fila)
    return {"referencia": fila.referencia, "estado": fila.estado,
            "creado_en": fecha(fila.creado_en), "piloto": True}


@router.get("/admin/plataforma/solicitudes-legales")
def listar(response: Response, limite: int = Query(25, ge=1, le=100),
           antes_de: int | None = Query(None, ge=1),
           estado: EstadoSolicitud | None = None,
           db: Session = Depends(get_db), actor: Usuario = Depends(get_current_super_admin)):
    response.headers["Cache-Control"] = "private, no-store"
    q = select(SolicitudLegal)
    if antes_de is not None:
        q = q.where(SolicitudLegal.id < antes_de)
    if estado is not None:
        q = q.where(SolicitudLegal.estado == estado.value)
    filas = list(db.scalars(q.order_by(SolicitudLegal.id.desc()).limit(limite + 1)))
    pagina = filas[:limite]
    return {"items": [resumen(f) for f in pagina],
            "siguiente": pagina[-1].id if len(filas) > limite else None}


@router.get("/admin/plataforma/solicitudes-legales/{solicitud_id}")
def detalle(solicitud_id: int, response: Response, db: Session = Depends(get_db),
            actor: Usuario = Depends(get_current_super_admin)):
    response.headers["Cache-Control"] = "private, no-store"
    fila = db.get(SolicitudLegal, solicitud_id)
    if fila is None:
        raise HTTPException(404, "Solicitud no encontrada")
    registrar_accion_admin(db, actor.id, "LEGAL_CONSULTAR", fila.id)
    result = {**resumen(fila), "contacto": fila.contacto, "detalle": fila.detalle}
    db.commit()
    return result


@router.patch("/admin/plataforma/solicitudes-legales/{solicitud_id}")
def cambiar(solicitud_id: int, datos: SolicitudLegalCambio, response: Response,
            db: Session = Depends(get_db), actor: Usuario = Depends(get_current_super_admin)):
    response.headers["Cache-Control"] = "private, no-store"
    if datos.estado not in TRANSICIONES[datos.estado_anterior]:
        raise HTTPException(409, "Transición no permitida")
    if db.get(SolicitudLegal, solicitud_id) is None:
        raise HTTPException(404, "Solicitud no encontrada")
    result = db.execute(update(SolicitudLegal).where(
        SolicitudLegal.id == solicitud_id, SolicitudLegal.estado == datos.estado_anterior.value,
    ).values(estado=datos.estado.value, actualizado_en=datetime.now(UTC)))
    if result.rowcount != 1:
        db.rollback()
        raise HTTPException(409, "El estado cambió; actualizá la solicitud")
    registrar_accion_admin(db, actor.id, "LEGAL_" + datos.estado.value, solicitud_id)
    db.commit()
    fila = db.get(SolicitudLegal, solicitud_id)
    return resumen(fila)
