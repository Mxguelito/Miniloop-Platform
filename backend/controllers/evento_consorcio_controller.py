from datetime import date
from typing import Literal, Annotated
from fastapi import APIRouter, Depends, HTTPException, Response
from pydantic import BaseModel, ConfigDict, StringConstraints
from sqlalchemy import select
from database import get_db
from dependencies.auth_dependency import get_current_user
from models.evento_consorcio import EventoConsorcio
from repositories.consorcio_repository import ConsorcioRepository
from services.suscripcion_service import SuscripcionService

router = APIRouter(prefix="/consorcios/{consorcio_id}/eventos", tags=["Calendario"])

class EventoCreate(BaseModel):
    titulo: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=150)]
    categoria: Literal["ASAMBLEA", "MANTENIMIENTO", "SEGURIDAD", "VENCIMIENTO", "OTRO"]
    fecha: date
    descripcion: Annotated[str, StringConstraints(max_length=2000)] = ""

class EventoResponse(EventoCreate):
    model_config = ConfigDict(from_attributes=True)
    id: int

def acceso(db, consorcio_id, usuario, admin=False):
    repo = ConsorcioRepository(db)
    if not repo.es_miembro(consorcio_id, usuario.id) or (admin and not repo.es_administrador(consorcio_id, usuario.id)):
        raise HTTPException(403, "No tenés permisos")
    SuscripcionService(db).validar_acceso(consorcio_id)

@router.get("", response_model=list[EventoResponse])
def listar(consorcio_id: int, db=Depends(get_db), usuario=Depends(get_current_user)):
    acceso(db, consorcio_id, usuario)
    return db.scalars(select(EventoConsorcio).where(EventoConsorcio.consorcio_id == consorcio_id).order_by(EventoConsorcio.fecha, EventoConsorcio.id)).all()

@router.post("", response_model=EventoResponse, status_code=201)
def crear(consorcio_id: int, data: EventoCreate, db=Depends(get_db), usuario=Depends(get_current_user)):
    acceso(db, consorcio_id, usuario, True)
    evento = EventoConsorcio(consorcio_id=consorcio_id, **data.model_dump())
    db.add(evento)
    db.commit()
    db.refresh(evento)
    return evento

def buscar(db, consorcio_id, evento_id):
    evento = db.scalar(select(EventoConsorcio).where(EventoConsorcio.consorcio_id == consorcio_id, EventoConsorcio.id == evento_id).with_for_update())
    if evento is None:
        raise HTTPException(404, "Evento no encontrado")
    return evento

@router.put("/{evento_id}", response_model=EventoResponse)
def actualizar(consorcio_id: int, evento_id: int, data: EventoCreate, db=Depends(get_db), usuario=Depends(get_current_user)):
    acceso(db, consorcio_id, usuario, True)
    evento = buscar(db, consorcio_id, evento_id)
    for campo, valor in data.model_dump().items():
        setattr(evento, campo, valor)
    db.commit()
    db.refresh(evento)
    return evento

@router.delete("/{evento_id}", status_code=204)
def eliminar(consorcio_id: int, evento_id: int, db=Depends(get_db), usuario=Depends(get_current_user)):
    acceso(db, consorcio_id, usuario, True)
    db.delete(buscar(db, consorcio_id, evento_id))
    db.commit()
    return Response(status_code=204)
