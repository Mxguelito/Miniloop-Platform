"""Contract acceptance rehearsal. Never modifies a subscription or payment."""
from datetime import UTC
from uuid import uuid4

from fastapi import APIRouter, Depends, HTTPException, Query, Response
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from core.config import obtener_configuracion
from core.contrato_piloto import documento_actual
from database import get_db
from dependencies.auth_dependency import get_current_user
from models.aceptacion_contrato_piloto import AceptacionContratoPiloto as Aceptacion
from models.usuario import Usuario
from repositories.consorcio_repository import ConsorcioRepository
from schemas.contrato_piloto import ConfirmacionContratoPiloto


def piloto_habilitado():
    config = obtener_configuracion()
    if config.es_produccion or not config.enable_contract_acceptance_pilot:
        raise HTTPException(404, "Piloto contractual no disponible")


router = APIRouter(
    prefix="/consorcios/{consorcio_id}/contrato-piloto",
    tags=["Contrato ficticio"], dependencies=[Depends(piloto_habilitado)],
)


def verificar_admin(consorcio_id: int, db: Session, usuario: Usuario):
    # Technical membership only, never evidence of legal representation.
    if not ConsorcioRepository(db).es_administrador(consorcio_id, usuario.id):
        raise HTTPException(403, "Se requiere administración de este consorcio")


def recibo(fila: Aceptacion):
    return {
        "referencia": fila.referencia, "consorcio_id": fila.consorcio_id,
        "usuario_id": fila.usuario_id, "version": fila.version, "titulo": fila.titulo,
        "sha256": fila.sha256, "texto": fila.texto, "piloto": True,
        "creado_en": fila.creado_en if fila.creado_en.tzinfo else fila.creado_en.replace(tzinfo=UTC),
    }


def misma_version(fila: Aceptacion, doc: dict[str, str]) -> bool:
    return fila.sha256 == doc["sha256"] and fila.texto == doc["texto"] and fila.titulo == doc["titulo"]


def buscar(db, consorcio_id, usuario_id, version):
    return db.scalar(select(Aceptacion).where(
        Aceptacion.consorcio_id == consorcio_id, Aceptacion.usuario_id == usuario_id,
        Aceptacion.version == version,
    ))


@router.get("")
def consultar(consorcio_id: int, response: Response, db: Session = Depends(get_db),
              usuario: Usuario = Depends(get_current_user)):
    verificar_admin(consorcio_id, db, usuario)
    response.headers["Cache-Control"] = "private, no-store"
    doc = documento_actual()
    anterior = buscar(db, consorcio_id, usuario.id, doc["version"])
    if anterior is not None and not misma_version(anterior, doc):
        raise HTTPException(409, "Versión de documento inconsistente")
    return {"piloto": True, "documento": doc, "aceptacion": recibo(anterior) if anterior else None}


@router.post("")
def confirmar(consorcio_id: int, datos: ConfirmacionContratoPiloto, response: Response,
              db: Session = Depends(get_db), usuario: Usuario = Depends(get_current_user)):
    verificar_admin(consorcio_id, db, usuario)
    response.headers["Cache-Control"] = "private, no-store"
    doc = documento_actual()
    if datos.version != doc["version"] or datos.sha256 != doc["sha256"]:
        raise HTTPException(409, "El documento cambió; volvé a consultarlo")
    anterior = buscar(db, consorcio_id, usuario.id, doc["version"])
    if anterior is not None:
        if not misma_version(anterior, doc):
            raise HTTPException(409, "Versión de documento inconsistente")
        return recibo(anterior)
    fila = Aceptacion(
        referencia=str(uuid4()), consorcio_id=consorcio_id, usuario_id=usuario.id, **doc,
    )
    db.add(fila)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        anterior = buscar(db, consorcio_id, usuario.id, doc["version"])
        if anterior is None or not misma_version(anterior, doc):
            raise HTTPException(409, "No pudimos registrar la aceptación; volvé a consultar")
        return recibo(anterior)
    db.refresh(fila)
    response.status_code = 201
    return recibo(fila)


@router.get("/historial")
def historial(consorcio_id: int, response: Response, limite: int = Query(10, ge=1, le=25),
              antes_de: int | None = Query(None, ge=1), db: Session = Depends(get_db),
              usuario: Usuario = Depends(get_current_user)):
    verificar_admin(consorcio_id, db, usuario)
    response.headers["Cache-Control"] = "private, no-store"
    q = select(Aceptacion).where(Aceptacion.consorcio_id == consorcio_id, Aceptacion.usuario_id == usuario.id)
    if antes_de is not None:
        q = q.where(Aceptacion.id < antes_de)
    filas = list(db.scalars(q.order_by(Aceptacion.id.desc()).limit(limite + 1)))
    pagina = filas[:limite]
    return {"items": [recibo(f) for f in pagina], "siguiente": pagina[-1].id if len(filas) > limite else None}
