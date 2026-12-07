
from sqlalchemy import select
from sqlalchemy.orm import Session

from models.plan import Plan


class PlanRepository:

    def __init__(self, db: Session):
        self.db = db

    # =========================
    # LISTAR PLANES ACTIVOS
    # =========================

    def listar_activos(self) -> list[Plan]:

        consulta = (
            select(Plan)
            .where(Plan.activo.is_(True))
            .order_by(
                Plan.limite_unidades.asc(),
                Plan.id.asc()
            )
        )

        return list(
            self.db.execute(consulta)
            .scalars()
            .all()
        )

    # =========================
    # BUSCAR PLAN POR CÓDIGO
    # =========================

    def buscar_por_codigo(
        self,
        codigo: str
    ) -> Plan | None:

        consulta = (
            select(Plan)
            .where(
                Plan.codigo == codigo,
                Plan.activo.is_(True)
            )
        )

        return (
            self.db.execute(consulta)
            .scalar_one_or_none()
        )
