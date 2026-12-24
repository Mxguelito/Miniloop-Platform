from decimal import Decimal, ROUND_HALF_UP

from fastapi import HTTPException
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from models.comercio import Comercio
from models.pedido import Pedido
from models.usuario_comercio import UsuarioComercio
from models.valoracion_comercio import ValoracionComercio
from repositories.comercio_repository import ComercioRepository
from schemas.valoracion_comercio import MiValoracionResponse, ResumenValoracionResponse


MIN_CLIENTES = 3


class ValoracionComercioService:
    def __init__(self, db: Session):
        self.db = db

    def _pedido_propio(self, pedido_id: int, usuario_id: int, bloquear: bool = False):
        q = select(Pedido).where(Pedido.id == pedido_id, Pedido.usuario_id == usuario_id)
        if bloquear:
            q = q.with_for_update().execution_options(populate_existing=True)
        pedido = self.db.scalar(q)
        if pedido is None:
            raise HTTPException(404, "Pedido no encontrado")
        return pedido

    def _elegible(self, pedido: Pedido):
        return pedido.estado == "ENTREGADO" and not ComercioRepository(self.db).es_propietario(pedido.comercio_id, pedido.usuario_id)

    def obtener(self, pedido_id: int, usuario_id: int):
        pedido = self._pedido_propio(pedido_id, usuario_id)
        actual = self.db.get(ValoracionComercio, pedido_id)
        return MiValoracionResponse(puntuacion=actual.puntuacion if actual else None, puede_valorar=self._elegible(pedido))

    def cambiar(self, pedido_id: int, usuario_id: int, puntuacion: int | None):
        # La fila de pedido serializa todas las ediciones de su única valoración.
        try:
            pedido = self._pedido_propio(pedido_id, usuario_id, bloquear=True)
            elegible = self._elegible(pedido)
            actual = self.db.get(ValoracionComercio, pedido_id)
            if puntuacion is None:
                if actual is not None:
                    self.db.delete(actual)
            else:
                if not elegible:
                    raise HTTPException(409, "Solo podés valorar compras entregadas de comercios ajenos")
                if isinstance(puntuacion, bool) or not isinstance(puntuacion, int) or not 1 <= puntuacion <= 5:
                    raise HTTPException(422, "La puntuación debe ser un entero de 1 a 5")
                if actual is None:
                    self.db.add(ValoracionComercio(pedido_id=pedido_id, puntuacion=puntuacion))
                else:
                    actual.puntuacion = puntuacion
            self.db.commit()
            return MiValoracionResponse(puntuacion=puntuacion, puede_valorar=elegible)
        except Exception:
            self.db.rollback()
            raise

    def resumen(self, comercio_id: int):
        comercio = self.db.get(Comercio, comercio_id)
        if comercio is None or comercio.estado != "ACTIVO":
            raise HTTPException(404, "Comercio no disponible")
        # Igual peso para cada cliente, aunque compre muchas veces. Sin datos individuales.
        es_propietario = select(UsuarioComercio.usuario_id).where(
            UsuarioComercio.usuario_id == Pedido.usuario_id, UsuarioComercio.comercio_id == comercio_id,
            UsuarioComercio.rol == "PROPIETARIO").exists()
        por_cliente = select(Pedido.usuario_id, func.avg(ValoracionComercio.puntuacion).label("promedio"),
            func.count(ValoracionComercio.pedido_id).label("cantidad")).join(
                ValoracionComercio, ValoracionComercio.pedido_id == Pedido.id).where(
                    Pedido.comercio_id == comercio_id, Pedido.estado == "ENTREGADO", ~es_propietario
                ).group_by(Pedido.usuario_id).subquery()
        clientes, promedio, cantidad = self.db.execute(select(func.count(), func.avg(por_cliente.c.promedio),
            func.sum(por_cliente.c.cantidad))).one()
        if clientes < MIN_CLIENTES:
            return ResumenValoracionResponse()
        return ResumenValoracionResponse(promedio=float(Decimal(str(promedio)).quantize(Decimal("0.1"), rounding=ROUND_HALF_UP)),
                                        compras_valoradas=cantidad)
