from fastapi import APIRouter, Depends, Response
from sqlalchemy.orm import Session
from database import get_db
from dependencies.auth_dependency import get_current_user
from services.actividad_service import listar_actividad

router = APIRouter(tags=["Actividad"])


@router.get("/actividad")
def actividad(response: Response, db: Session = Depends(get_db), usuario=Depends(get_current_user)):
    response.headers["Cache-Control"] = "private, no-store"
    return listar_actividad(db, usuario.id)
