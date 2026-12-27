from fastapi import APIRouter, Depends, Response, status
from sqlalchemy.orm import Session

from database import get_db
from schemas.zona import ZonaCreate, ZonaResponse
from dependencies.auth_dependency import get_current_super_admin
from services.zona_service import ZonaService


router = APIRouter(
    prefix="/zonas",
    tags=["Zonas"]
)


# =========================
# LISTAR ZONAS ACTIVAS
# =========================

@router.get(
    "",
    response_model=list[ZonaResponse]
)
def listar_zonas_activas(
    response: Response,
    db: Session = Depends(get_db)
):
    response.headers["Cache-Control"] = "no-store"
    service = ZonaService(db)

    return service.listar_activas()

@router.get("/admin", response_model=list[ZonaResponse], dependencies=[Depends(get_current_super_admin)])
def listar_zonas_administracion(response: Response, db: Session = Depends(get_db)):
    response.headers["Cache-Control"] = "private, no-store"
    return ZonaService(db).listar_todas()


@router.post("/admin", response_model=ZonaResponse, status_code=status.HTTP_201_CREATED)
def crear_zona(data: ZonaCreate, response: Response, db: Session = Depends(get_db),
               admin=Depends(get_current_super_admin)):
    response.headers["Cache-Control"] = "private, no-store"
    return ZonaService(db).crear(data, admin.id)
