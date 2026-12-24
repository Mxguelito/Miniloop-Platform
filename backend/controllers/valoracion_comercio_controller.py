from fastapi import APIRouter, Depends, Response
from sqlalchemy.orm import Session

from database import get_db
from dependencies.auth_dependency import get_current_user
from models.usuario import Usuario
from schemas.valoracion_comercio import MiValoracionResponse, ResumenValoracionResponse, ValoracionCreate
from services.valoracion_comercio_service import ValoracionComercioService

router = APIRouter(tags=["Valoraciones verificadas de comercios"])


@router.get("/pedidos/{pedido_id}/valoracion-comercio", response_model=MiValoracionResponse)
def obtener(pedido_id: int, response: Response, db: Session = Depends(get_db), usuario: Usuario = Depends(get_current_user)):
    response.headers["Cache-Control"] = "private, no-store"
    return ValoracionComercioService(db).obtener(pedido_id, usuario.id)


@router.put("/pedidos/{pedido_id}/valoracion-comercio", response_model=MiValoracionResponse)
def guardar(pedido_id: int, data: ValoracionCreate, response: Response, db: Session = Depends(get_db), usuario: Usuario = Depends(get_current_user)):
    response.headers["Cache-Control"] = "private, no-store"
    return ValoracionComercioService(db).cambiar(pedido_id, usuario.id, data.puntuacion)


@router.delete("/pedidos/{pedido_id}/valoracion-comercio", response_model=MiValoracionResponse)
def quitar(pedido_id: int, response: Response, db: Session = Depends(get_db), usuario: Usuario = Depends(get_current_user)):
    response.headers["Cache-Control"] = "private, no-store"
    return ValoracionComercioService(db).cambiar(pedido_id, usuario.id, None)


@router.get("/comercios/{comercio_id}/valoraciones", response_model=ResumenValoracionResponse)
def resumen(comercio_id: int, response: Response, db: Session = Depends(get_db), usuario: Usuario = Depends(get_current_user)):
    response.headers["Cache-Control"] = "private, no-store"
    return ValoracionComercioService(db).resumen(comercio_id)
