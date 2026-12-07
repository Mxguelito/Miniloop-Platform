
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from database import get_db
from schemas.plan import PlanResponse
from services.plan_service import PlanService


router = APIRouter(
    prefix="/planes",
    tags=["Planes"]
)


# =========================
# LISTAR PLANES DISPONIBLES
# =========================

@router.get(
    "",
    response_model=list[PlanResponse]
)
def listar_planes(
    db: Session = Depends(get_db)
):

    service = PlanService(db)

    return service.listar()


# =========================
# OBTENER PLAN POR CÓDIGO
# =========================

@router.get(
    "/{codigo}",
    response_model=PlanResponse
)
def obtener_plan(
    codigo: str,
    db: Session = Depends(get_db)
):

    service = PlanService(db)

    return service.obtener(codigo)
