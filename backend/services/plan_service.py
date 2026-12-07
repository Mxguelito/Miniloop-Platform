
from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from models.plan import Plan
from repositories.plan_repository import PlanRepository


class PlanService:

    def __init__(self, db: Session):
        self.repository = PlanRepository(db)

    # =========================
    # LISTAR PLANES
    # =========================

    def listar(self) -> list[Plan]:

        return self.repository.listar_activos()

    # =========================
    # OBTENER PLAN
    # =========================

    def obtener(
        self,
        codigo: str
    ) -> Plan:

        plan = self.repository.buscar_por_codigo(
            codigo.strip().lower()
        )

        if not plan:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Plan no encontrado o no disponible"
            )

        return plan
