from fastapi import APIRouter, Depends, Query, Response
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session
from typing import Annotated
from database import get_db
from dependencies.auth_dependency import get_current_user
from services.notificacion_service import actividad_con_vistas, guardar_vistas, historial, leer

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
