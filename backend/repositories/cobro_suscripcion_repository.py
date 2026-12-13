
from sqlalchemy import select
from sqlalchemy.orm import Session
from models.suscripcion import Suscripcion

from models.cobro_suscripcion import CobroSuscripcion


class CobroSuscripcionRepository:

    def __init__(self, db: Session):
        self.db = db

    # =========================
    # BUSCAR POR ID DE COBRO
    # =========================

    def obtener_por_mercado_pago_id(
        self,
        mercado_pago_cobro_id: str,
    ) -> CobroSuscripcion | None:

        consulta = select(CobroSuscripcion).where(
            CobroSuscripcion.mercado_pago_cobro_id
            == mercado_pago_cobro_id
        )

        return self.db.execute(
            consulta
        ).scalar_one_or_none()

    # =========================
    # BUSCAR POR ID DE PAGO
    # =========================

    def obtener_por_pago_id(
        self,
        mercado_pago_pago_id: str,
    ) -> CobroSuscripcion | None:

        consulta = select(CobroSuscripcion).where(
            CobroSuscripcion.mercado_pago_pago_id
            == mercado_pago_pago_id
        )

        return self.db.execute(
            consulta
        ).scalar_one_or_none()

    # =========================
    # CREAR COBRO
    # =========================

    def crear(
        self,
        cobro: CobroSuscripcion,
    ) -> CobroSuscripcion:

        self.db.add(cobro)
        self.db.flush()

        return cobro


        # =========================
    # LISTAR COBROS POR CONSORCIO
    # =========================

    def listar_por_consorcio(
        self,
        consorcio_id: int,
    ) -> list[CobroSuscripcion]:

        consulta = (
            select(CobroSuscripcion)
            .join(
                Suscripcion,
                Suscripcion.id == CobroSuscripcion.suscripcion_id,
            )
            .where(
                Suscripcion.consorcio_id == consorcio_id
            )
            .order_by(
                CobroSuscripcion.fecha_aprobacion.desc(),
                CobroSuscripcion.id.desc(),
            )
        )

        return list(
            self.db.execute(consulta).scalars().all()
        )
