
from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from models.consorcio import Consorcio
from models.plan import Plan
from models.suscripcion import Suscripcion
from repositories.suscripcion_repository import SuscripcionRepository
from repositories.unidad_repository import UnidadRepository


class SuscripcionService:

    def __init__(self, db: Session):
        self.db = db
        self.repository = SuscripcionRepository(db)
        self.unidad_repository = UnidadRepository(db)

    # =========================
    # VALIDAR SUSCRIPCION VIGENTE
    # =========================

    def validar_acceso(
        self,
        consorcio_id: int
    ) -> Suscripcion:

        suscripcion = self.repository.obtener_vigente(
            consorcio_id
        )

        if suscripcion is None:
            raise HTTPException(
                status_code=status.HTTP_402_PAYMENT_REQUIRED,
                detail=(
                    "El consorcio necesita una "
                    "suscripción activa y vigente."
                )
            )

        return suscripcion

    # =========================
    # VALIDAR LIMITE DE UNIDADES
    # =========================

    def validar_capacidad(
        self,
        consorcio_id: int
    ) -> None:

        # Bloquear el consorcio durante la operación
        consulta = (
            select(Consorcio.id)
            .where(Consorcio.id == consorcio_id)
            .with_for_update()
        )

        self.db.execute(consulta).scalar_one()

        suscripcion = self.validar_acceso(
            consorcio_id
        )

        plan = self.db.get(
            Plan,
            suscripcion.plan_id
        )

        if plan is None:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="No se encontró el plan contratado."
            )

        cantidad = (
            self.unidad_repository.contar_por_consorcio(
                consorcio_id
            )
        )

        if cantidad >= plan.limite_unidades:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=(
                    f"Alcanzaste el límite de "
                    f"{plan.limite_unidades} unidades "
                    f"del plan {plan.nombre}. "
                    "Ampliá tu plan para continuar."
                )
            )
