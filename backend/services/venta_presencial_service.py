from datetime import datetime, date, UTC
from decimal import Decimal
from zoneinfo import ZoneInfo

from fastapi import HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from models.comercio import Comercio
from models.producto import Producto
from models.venta_presencial import VentaPresencial, VentaPresencialItem
from repositories.comercio_repository import ComercioRepository
from services.auditoria_admin_service import registrar_accion_admin
from schemas.venta_presencial import VentaCreate, ResumenVentasResponse, VentaResponse


def ahora():
    return datetime.now(UTC)


def fecha_local(instante):
    return instante.astimezone(ZoneInfo("America/Argentina/Buenos_Aires")).date()


class VentaPresencialService:
    def __init__(self, db: Session):
        self.db = db

    def _acceso(self, comercio_id, usuario_id, bloquear=False):
        if not ComercioRepository(self.db).es_propietario(comercio_id, usuario_id):
            raise HTTPException(403, "Solo el propietario puede gestionar ventas")
        q = select(Comercio).where(Comercio.id == comercio_id)
        if bloquear:
            q = q.with_for_update().execution_options(populate_existing=True)
        comercio = self.db.scalar(q)
        if comercio is None:
            raise HTTPException(404, "Comercio no encontrado")
        return comercio

    def _productos(self, comercio_id, ids):
        return {p.id: p for p in self.db.scalars(select(Producto).where(
            Producto.comercio_id == comercio_id, Producto.id.in_(ids)
        ).order_by(Producto.id).with_for_update().execution_options(populate_existing=True)).all()}

    def crear(self, comercio_id, usuario_id, data: VentaCreate):
        try:
            comercio = self._acceso(comercio_id, usuario_id, True)
            anterior = self.db.scalar(select(VentaPresencial).where(
                VentaPresencial.comercio_id == comercio_id, VentaPresencial.operacion_id == str(data.operacion_id)
            ).options(selectinload(VentaPresencial.items)))
            if anterior is not None:
                mismos = sorted((i.producto_id, i.cantidad, i.precio_unitario) for i in anterior.items) == sorted(
                    (i.producto_id, i.cantidad, i.precio_unitario) for i in data.items)
                if not mismos or anterior.medio_pago != data.medio_pago or anterior.total != data.total_confirmado:
                    raise HTTPException(409, "La operación ya fue usada con otros datos")
                resultado = VentaResponse.model_validate(anterior)
                self.db.rollback()
                return resultado
            if comercio.estado != "ACTIVO":
                raise HTTPException(409, "El comercio no está activo")
            productos = self._productos(comercio_id, [i.producto_id for i in data.items])
            instante = ahora()
            venta = VentaPresencial(comercio_id=comercio_id, registrado_por=usuario_id,
                operacion_id=str(data.operacion_id), fecha=fecha_local(instante), creado_en=instante,
                medio_pago=data.medio_pago, total=data.total_confirmado)
            for item in data.items:
                producto = productos.get(item.producto_id)
                if producto is None or producto.estado != "ACTIVO":
                    raise HTTPException(409, "Un producto ya no está disponible")
                if producto.precio != item.precio_unitario:
                    raise HTTPException(409, "Cambió un precio. Actualizá el catálogo y revisá la venta.")
                if producto.stock < item.cantidad:
                    raise HTTPException(409, f"Stock insuficiente para {producto.nombre}")
                producto.stock -= item.cantidad
                venta.items.append(VentaPresencialItem(producto_id=producto.id, nombre=producto.nombre,
                    cantidad=item.cantidad, precio_unitario=producto.precio))
            self.db.add(venta)
            self.db.flush()
            registrar_accion_admin(self.db, usuario_id, "VENTA_PRESENCIAL_CREADA", venta.id)
            resultado = VentaResponse.model_validate(venta)
            self.db.commit()
            return resultado
        except Exception:
            self.db.rollback()
            raise

    def listar(self, comercio_id, usuario_id, fecha: date | None = None):
        self._acceso(comercio_id, usuario_id)
        fecha = fecha or fecha_local(ahora())
        ventas = self.db.scalars(select(VentaPresencial).where(
            VentaPresencial.comercio_id == comercio_id, VentaPresencial.fecha == fecha
        ).options(selectinload(VentaPresencial.items)).order_by(VentaPresencial.id.desc())).all()
        activas = [v for v in ventas if v.anulado_en is None]
        por_medio = {}
        for v in activas:
            por_medio[v.medio_pago] = por_medio.get(v.medio_pago, Decimal("0")) + v.total
        return ResumenVentasResponse(fecha=fecha, cantidad=len(activas),
            total_cobrado=sum(por_medio.values(), Decimal("0")), por_medio=por_medio, ventas=ventas)

    def anular(self, comercio_id, usuario_id, venta_id, motivo):
        try:
            self._acceso(comercio_id, usuario_id, True)
            venta = self.db.scalar(select(VentaPresencial).where(
                VentaPresencial.comercio_id == comercio_id, VentaPresencial.id == venta_id
            ).options(selectinload(VentaPresencial.items)).with_for_update())
            if venta is None:
                raise HTTPException(404, "Venta no encontrada")
            instante = ahora()
            if venta.anulado_en is not None or venta.fecha != fecha_local(instante):
                raise HTTPException(409, "Solo se puede anular una venta no anulada del día")
            productos = self._productos(comercio_id, [i.producto_id for i in venta.items])
            for item in venta.items:
                producto = productos[item.producto_id]
                if producto.stock + item.cantidad > 2147483647:
                    raise HTTPException(409, "El stock excede el límite permitido")
                producto.stock += item.cantidad
            venta.anulado_en, venta.anulado_por, venta.motivo_anulacion = instante, usuario_id, motivo
            registrar_accion_admin(self.db, usuario_id, "VENTA_PRESENCIAL_ANULADA", venta.id)
            resultado = VentaResponse.model_validate(venta)
            self.db.commit()
            return resultado
        except Exception:
            self.db.rollback()
            raise
