
from datetime import datetime, timezone
from sqlalchemy import select
from sqlalchemy.orm import Session

from models.plan import Plan
from models.suscripcion import Suscripcion


class SuscripcionRepository:

    def __init__(self, db: Session):
        self.db = db

    # =========================
    # CREAR SUSCRIPCION PENDIENTE
    # =========================

    def crear_pendiente(
        self,
        consorcio_id: int,
        plan: Plan
    ) -> Suscripcion:

        suscripcion = Suscripcion(
            consorcio_id=consorcio_id,
            plan_id=plan.id,
            estado="PENDIENTE",
            precio_contratado=plan.precio_mensual,
            moneda=plan.moneda
        )

        self.db.add(suscripcion)
        self.db.flush()

        return suscripcion

    # =========================
    # OBTENER ULTIMA SUSCRIPCION
    # =========================

    def obtener_ultima(
        self,
        consorcio_id: int
    ) -> Suscripcion | None:

        consulta = (
            select(Suscripcion)
            .where(
                Suscripcion.consorcio_id == consorcio_id
            )
            .order_by(Suscripcion.id.desc())
            .limit(1)
        )

        return self.db.execute(
            consulta
        ).scalar_one_or_none()


        # =========================
    # OBTENER SUSCRIPCION ACTIVA VENCIDA
    # =========================

    def obtener_activa_vencida(
        self,
        consorcio_id: int,
    ) -> Suscripcion | None:

        ahora = datetime.now(timezone.utc)

        consulta = (
            select(Suscripcion)
            .where(
                Suscripcion.consorcio_id == consorcio_id,
                Suscripcion.estado == "ACTIVA",
                Suscripcion.fecha_vencimiento <= ahora,
            )
            .with_for_update()
        )

        return self.db.execute(
            consulta
        ).scalar_one_or_none()


    # =========================
    # OBTENER SUSCRIPCION VIGENTE
    # =========================

    def obtener_vigente(
        self,
        consorcio_id: int
    ) -> Suscripcion | None:

        ahora = datetime.now(timezone.utc)

        consulta = (
            select(Suscripcion)
            .where(
                Suscripcion.consorcio_id == consorcio_id,
                Suscripcion.estado == "ACTIVA",
                Suscripcion.fecha_inicio <= ahora,
                Suscripcion.fecha_vencimiento > ahora
            )
        )

        return self.db.execute(
            consulta
        ).scalar_one_or_none()


        # =========================
    # BUSCAR POR ID DE MERCADO PAGO
    # =========================

    def obtener_por_mercado_pago_id(
        self,
        mercado_pago_id: str,
        bloquear: bool = False,
    ) -> Suscripcion | None:

        consulta = (
            select(Suscripcion)
            .where(
                Suscripcion.mercado_pago_id == mercado_pago_id
            )
        )

        if bloquear:
            consulta = consulta.with_for_update()

        return self.db.execute(
            consulta
        ).scalar_one_or_none()

