from fastapi import HTTPException
from sqlalchemy.orm import Session

from models.comercio import Comercio
from models.zona import Zona
from repositories.repartidor_repository import RepartidorRepository
from schemas.catalogo_cliente import CotizacionDelivery
from strategies.delivery_strategy import COSTO_DELIVERY


class CotizacionDeliveryService:
    def __init__(self, db: Session):
        self.db = db

    def obtener(self, comercio_id: int, usuario_id: int):
        comercio = self.db.get(Comercio, comercio_id)
        if comercio is None:
            raise HTTPException(404, "Comercio no encontrado")
        return self.para_comercio(comercio, usuario_id)

    def para_comercio(self, comercio: Comercio, usuario_id: int):
        zona = self.db.get(Zona, comercio.zona_id) if comercio.zona_id is not None else None
        motivo = None
        if comercio.estado != "ACTIVO" or comercio.disponibilidad_pedidos != "RECIBIENDO_PEDIDOS":
            motivo = "El comercio no está recibiendo pedidos"
        elif zona is None or zona.estado != "ACTIVA":
            motivo = "El comercio no tiene una zona Delivery activa"
        elif not RepartidorRepository(self.db).existe_disponible_en_zona(zona.id, usuario_id, comercio.id):
            motivo = "No hay repartidores disponibles en esta zona"
        return CotizacionDelivery(disponible=motivo is None, costo=COSTO_DELIVERY,
                                  zona=zona.nombre if zona else None, zona_id=zona.id if zona else None, motivo=motivo)
