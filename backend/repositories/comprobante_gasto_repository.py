from sqlalchemy import select
from sqlalchemy.orm import Session

from models.comprobante_gasto import ComprobanteGasto


class ComprobanteGastoRepository:

    def __init__(self, db: Session):
        self.db = db

    def obtener_por_gasto(
        self,
        gasto_id: int
    ) -> ComprobanteGasto | None:

        consulta = select(ComprobanteGasto).where(
            ComprobanteGasto.gasto_id == gasto_id
        )

        return self.db.execute(
            consulta
        ).scalar_one_or_none()

    def existe(self, gasto_id: int) -> bool:

        consulta = select(ComprobanteGasto.id).where(
            ComprobanteGasto.gasto_id == gasto_id
        )

        return self.db.execute(
            consulta
        ).scalar_one_or_none() is not None

    def crear(
        self,
        gasto_id: int,
        nombre_archivo: str,
        tipo_contenido: str,
        contenido: bytes
    ) -> ComprobanteGasto:

        comprobante = ComprobanteGasto(
            gasto_id=gasto_id,
            nombre_archivo=nombre_archivo,
            tipo_contenido=tipo_contenido,
            contenido=contenido
        )

        self.db.add(comprobante)
        self.db.flush()

        return comprobante


    def listar_gastos_con_comprobante(
        self,
        consorcio_id: int
    ) -> set[int]:

        from models.gasto import Gasto

        consulta = (
            select(ComprobanteGasto.gasto_id)
            .join(
                Gasto,
                Gasto.id == ComprobanteGasto.gasto_id
            )
            .where(
                Gasto.consorcio_id == consorcio_id
            )
        )

        return set(
            self.db.execute(consulta).scalars().all()
        )