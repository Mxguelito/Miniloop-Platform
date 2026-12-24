from datetime import date

from fastapi import APIRouter, Depends, Query, Response
from sqlalchemy.orm import Session

from database import get_db
from dependencies.auth_dependency import get_current_user
from models.usuario import Usuario
from schemas.resumen_comercial import ResumenComercialResponse
from services.resumen_comercial_service import ResumenComercialService

router = APIRouter(prefix="/comercios/{comercio_id}/resumen-comercial", tags=["Resumen comercial"])


@router.get("", response_model=ResumenComercialResponse)
def resumen_comercial(comercio_id: int, response: Response,
                      desde: date | None = None, hasta: date | None = None,
                      umbral_stock: int = Query(5, ge=0, le=1000),
                      db: Session = Depends(get_db), usuario: Usuario = Depends(get_current_user)):
    response.headers["Cache-Control"] = "private, no-store"
    return ResumenComercialService(db).obtener(comercio_id, usuario.id, desde, hasta, umbral_stock)
