from fastapi import APIRouter, Depends, Query, Response
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session
from typing import Annotated
from database import get_db
from dependencies.auth_dependency import get_current_user
from services.notificacion_service import actividad_con_vistas, guardar_vistas, historial, leer
from services import push_service

router = APIRouter(tags=["Actividad"])


class Vistas(BaseModel):
    claves: list[Annotated[str, Field(max_length=500)]] = Field(max_length=1000)


class Lecturas(BaseModel):
    ids: list[Annotated[int, Field(gt=0)]] = Field(default_factory=list, max_length=100)
    hasta: int | None = Field(default=None, gt=0)


@router.get("/actividad")
def actividad(response: Response, db: Session = Depends(get_db), usuario=Depends(get_current_user)):
    response.headers["Cache-Control"] = "private, no-store"
    return actividad_con_vistas(db, usuario.id)


@router.post("/actividad/vistas", status_code=204)
def vistas(body: Vistas, db: Session = Depends(get_db), usuario=Depends(get_current_user)):
    guardar_vistas(db, usuario.id, body.claves)


@router.get("/actividad/historial")
def actividad_historial(response: Response, antes: int | None = Query(None, gt=0),
                        limite: int = Query(50, ge=1, le=100), db: Session = Depends(get_db),
                        usuario=Depends(get_current_user)):
    response.headers["Cache-Control"] = "private, no-store"
    return historial(db, usuario.id, antes, limite)


@router.post("/actividad/historial/leer", status_code=204)
def actividad_leer(body: Lecturas, db: Session = Depends(get_db), usuario=Depends(get_current_user)):
    leer(db, usuario.id, body.ids, body.hasta)




class PushEndpoint(BaseModel):
    endpoint: str = Field(min_length=1, max_length=2048)


class PushAlta(PushEndpoint):
    p256dh: str = Field(min_length=1, max_length=100)
    auth: str = Field(min_length=1, max_length=32)


@router.get("/actividad/push/config")
def push_config(response: Response, usuario=Depends(get_current_user)):
    response.headers["Cache-Control"] = "private, no-store"
    return push_service.configuracion()


@router.post("/actividad/push/estado")
def push_estado(body: PushEndpoint, response: Response, db: Session = Depends(get_db), usuario=Depends(get_current_user)):
    response.headers["Cache-Control"] = "private, no-store"
    return {"activo": push_service.estado(db, usuario.id, body.endpoint)}


@router.post("/actividad/push/suscribir", status_code=204)
def push_suscribir(body: PushAlta, db: Session = Depends(get_db), usuario=Depends(get_current_user)):
    push_service.suscribir(db, usuario.id, body.endpoint, body.p256dh, body.auth)


@router.post("/actividad/push/desuscribir", status_code=204)
def push_desuscribir(body: PushEndpoint, db: Session = Depends(get_db), usuario=Depends(get_current_user)):
    push_service.desuscribir(db, usuario.id, body.endpoint)
