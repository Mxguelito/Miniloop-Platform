from fastapi import APIRouter, Depends, Response
from sqlalchemy.orm import Session

from database import get_db
from dependencies.auth_dependency import get_current_user
from models.usuario import Usuario
from schemas.comercio_comunitario import ComercioComunitarioResponse, ZonaComercialUpdate
from services.comercio_comunitario_service import ComercioComunitarioService

router = APIRouter(prefix="/consorcios", tags=["Comercio comunitario"])


@router.get("/{consorcio_id}/comercios", response_model=ComercioComunitarioResponse)
def listar_comercios(consorcio_id: int, response: Response, db: Session = Depends(get_db),
                     usuario: Usuario = Depends(get_current_user)):
    response.headers["Cache-Control"] = "private, no-store"
    return ComercioComunitarioService(db).listar(consorcio_id, usuario.id)


@router.put("/{consorcio_id}/comercios/zona", response_model=ComercioComunitarioResponse)
def configurar_zona(consorcio_id: int, data: ZonaComercialUpdate, response: Response,
                    db: Session = Depends(get_db), usuario: Usuario = Depends(get_current_user)):
    response.headers["Cache-Control"] = "private, no-store"
    return ComercioComunitarioService(db).configurar(consorcio_id, usuario.id, data.zona_id)
