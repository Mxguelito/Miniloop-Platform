from fastapi import APIRouter, Depends, Response
from sqlalchemy.orm import Session

from database import get_db
from dependencies.auth_dependency import get_current_super_admin
from services.control_plataforma_service import obtener_control_plataforma

router = APIRouter(prefix="/admin/plataforma", tags=["Control de plataforma"],
                   dependencies=[Depends(get_current_super_admin)])


@router.get("/resumen")
def resumen(response: Response, db: Session = Depends(get_db)):
    response.headers["Cache-Control"] = "private, no-store"
    return obtener_control_plataforma(db)
