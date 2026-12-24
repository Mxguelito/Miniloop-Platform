from typing import Literal

from fastapi import APIRouter, Depends, Query, Response
from sqlalchemy.orm import Session

from database import get_db
from dependencies.auth_dependency import get_current_super_admin
from services.control_plataforma_service import obtener_control_plataforma
from services.directorio_plataforma_service import consultar_directorio, resumen_periodo

router = APIRouter(prefix="/admin/plataforma", tags=["Control de plataforma"],
                   dependencies=[Depends(get_current_super_admin)])


@router.get("/resumen")
def resumen(response: Response, db: Session = Depends(get_db)):
    response.headers["Cache-Control"] = "private, no-store"
    return obtener_control_plataforma(db)


@router.get("/registros/{area}")
def registros(
    area: Literal["usuarios", "consorcios", "comercios", "repartidores", "pedidos", "entregas", "suscripciones", "cobros"],
    response: Response,
    mes: str | None = None,
    estado: str | None = Query(None, max_length=40),
    q: str = Query("", max_length=100),
    pagina: int = Query(1, ge=1, le=100000),
    limite: int = Query(25, ge=1, le=100),
    db: Session = Depends(get_db),
):
    response.headers["Cache-Control"] = "private, no-store"
    return consultar_directorio(db, area, mes, estado, q, pagina, limite)


@router.get("/periodo")
def periodo(response: Response, mes: str, db: Session = Depends(get_db)):
    response.headers["Cache-Control"] = "private, no-store"
    return resumen_periodo(db, mes)
