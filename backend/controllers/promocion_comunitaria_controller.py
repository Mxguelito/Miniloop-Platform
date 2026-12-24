from fastapi import APIRouter, Depends, Response
from sqlalchemy.orm import Session

from database import get_db
from dependencies.auth_dependency import get_current_user
from models.usuario import Usuario
from schemas.promocion_comunitaria import PromocionCreate, PromocionResponse
from services.promocion_comunitaria_service import PromocionComunitariaService

router = APIRouter(prefix="/comercios/{comercio_id}/promocion-comunitaria", tags=["Promociones comunitarias"])


@router.get("", response_model=PromocionResponse | None)
def obtener(comercio_id: int, response: Response, db: Session = Depends(get_db),
            usuario: Usuario = Depends(get_current_user)):
    response.headers["Cache-Control"] = "private, no-store"
    return PromocionComunitariaService(db).obtener(comercio_id, usuario.id)


@router.put("", response_model=PromocionResponse)
def publicar(comercio_id: int, data: PromocionCreate, response: Response,
             db: Session = Depends(get_db), usuario: Usuario = Depends(get_current_user)):
    response.headers["Cache-Control"] = "private, no-store"
    return PromocionComunitariaService(db).publicar(comercio_id, usuario.id, data)


@router.patch("/pausar", response_model=PromocionResponse)
def pausar(comercio_id: int, response: Response, db: Session = Depends(get_db),
           usuario: Usuario = Depends(get_current_user)):
    response.headers["Cache-Control"] = "private, no-store"
    return PromocionComunitariaService(db).pausar(comercio_id, usuario.id)
