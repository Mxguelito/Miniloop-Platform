from datetime import date
from fastapi import APIRouter, Depends, Response, status
from sqlalchemy.orm import Session

from database import get_db
from dependencies.auth_dependency import get_current_user
from models.usuario import Usuario
from schemas.venta_presencial import VentaCreate, VentaResponse, ResumenVentasResponse, VentaAnulacion
from services.venta_presencial_service import VentaPresencialService

router = APIRouter(prefix="/comercios/{comercio_id}/ventas-presenciales", tags=["Ventas presenciales"])


@router.get("", response_model=ResumenVentasResponse)
def listar(comercio_id: int, response: Response, fecha: date | None = None,
           db: Session = Depends(get_db), usuario: Usuario = Depends(get_current_user)):
    response.headers["Cache-Control"] = "private, no-store"
    return VentaPresencialService(db).listar(comercio_id, usuario.id, fecha)


@router.post("", response_model=VentaResponse, status_code=status.HTTP_201_CREATED)
def crear(comercio_id: int, data: VentaCreate, response: Response,
          db: Session = Depends(get_db), usuario: Usuario = Depends(get_current_user)):
    response.headers["Cache-Control"] = "private, no-store"
    return VentaPresencialService(db).crear(comercio_id, usuario.id, data)


@router.post("/{venta_id}/anular", response_model=VentaResponse)
def anular(comercio_id: int, venta_id: int, data: VentaAnulacion, response: Response,
           db: Session = Depends(get_db), usuario: Usuario = Depends(get_current_user)):
    response.headers["Cache-Control"] = "private, no-store"
    return VentaPresencialService(db).anular(comercio_id, usuario.id, venta_id, data.motivo)
