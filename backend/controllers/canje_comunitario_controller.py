from fastapi import APIRouter, Depends, Response
from sqlalchemy.orm import Session

from database import get_db
from dependencies.auth_dependency import get_current_user
from models.usuario import Usuario
from schemas.promocion_comunitaria import CanjeClienteResponse, CanjeComercioResponse, CodigoCanje, SolicitudCanje
from services.canje_comunitario_service import CanjeComunitarioService

router = APIRouter(tags=["Canjes comunitarios"])


@router.post("/consorcios/{consorcio_id}/comercios/{comercio_id}/beneficio", response_model=CanjeClienteResponse)
def solicitar(consorcio_id: int, comercio_id: int, data: SolicitudCanje, response: Response,
              db: Session = Depends(get_db), usuario: Usuario = Depends(get_current_user)):
    response.headers["Cache-Control"] = "private, no-store"
    return CanjeComunitarioService(db).solicitar(consorcio_id, comercio_id, usuario.id, data.version)


@router.post("/comercios/{comercio_id}/beneficio/validar", response_model=CanjeComercioResponse)
def validar(comercio_id: int, data: CodigoCanje, response: Response,
            db: Session = Depends(get_db), usuario: Usuario = Depends(get_current_user)):
    response.headers["Cache-Control"] = "private, no-store"
    return CanjeComunitarioService(db).validar(comercio_id, usuario.id, data.codigo, False)


@router.post("/comercios/{comercio_id}/beneficio/canjear", response_model=CanjeComercioResponse)
def canjear(comercio_id: int, data: CodigoCanje, response: Response,
            db: Session = Depends(get_db), usuario: Usuario = Depends(get_current_user)):
    response.headers["Cache-Control"] = "private, no-store"
    return CanjeComunitarioService(db).validar(comercio_id, usuario.id, data.codigo, True)
