from sqlalchemy import select
from sqlalchemy.orm import Session

from models.cobro_suscripcion import CobroSuscripcion


class CobroSuscripcionRepository:

    def __init__(self, db: Session):
        self.db = db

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

    def crear(
        self,
        cobro: CobroSuscripcion,
    ) -> CobroSuscripcion:

        self.db.add(cobro)
        self.db.flush()

        return cobro