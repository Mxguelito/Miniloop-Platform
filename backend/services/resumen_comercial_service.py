from datetime import UTC, date, datetime, time, timedelta
from decimal import Decimal, ROUND_HALF_UP
from zoneinfo import ZoneInfo

from fastapi import HTTPException
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from models.pedido import Pedido
from models.pedido_item import PedidoItem
from models.producto import Producto
from models.venta_presencial import VentaPresencial, VentaPresencialItem
from repositories.comercio_repository import ComercioRepository
from schemas.resumen_comercial import ResumenComercialResponse
from services.venta_presencial_service import ahora, fecha_local

ZONA = ZoneInfo("America/Argentina/Buenos_Aires")
CERO = Decimal("0.00")


class ResumenComercialService:
    def __init__(self, db: Session):
        self.db = db

    def obtener(self, comercio_id: int, usuario_id: int, desde: date | None = None,
                hasta: date | None = None, umbral_stock: int = 5) -> ResumenComercialResponse:
        if not ComercioRepository(self.db).es_propietario(comercio_id, usuario_id):
            raise HTTPException(403, "Solo el propietario puede consultar la actividad comercial")
        hoy = fecha_local(ahora())
        if desde is None and hasta is None:
            hasta, desde = hoy, hoy - timedelta(days=6)
        if (desde is None or hasta is None or desde > hasta or hasta > hoy
                or (hasta - desde).days >= 90):
            raise HTTPException(422, "Elegí un período válido de hasta 90 días, sin fechas futuras")
        if not 0 <= umbral_stock <= 1000:
            raise HTTPException(422, "El umbral debe estar entre 0 y 1000 unidades")

        rango_ventas = (VentaPresencial.comercio_id == comercio_id,
                         VentaPresencial.fecha.between(desde, hasta))
        validas = (*rango_ventas, VentaPresencial.anulado_en.is_(None))
        dias = {dia: (cantidad, monto) for dia, cantidad, monto in self.db.execute(
            select(VentaPresencial.fecha, func.count(VentaPresencial.id), func.sum(VentaPresencial.total))
            .where(*validas).group_by(VentaPresencial.fecha))}
        cantidad = sum(v[0] for v in dias.values())
        total = sum((v[1] for v in dias.values()), CERO)
        anuladas = self.db.scalar(select(func.count(VentaPresencial.id)).where(
            *rango_ventas, VentaPresencial.anulado_en.is_not(None)))
        medios = dict(self.db.execute(select(VentaPresencial.medio_pago, func.sum(VentaPresencial.total))
                                    .where(*validas).group_by(VentaPresencial.medio_pago)).all())
        ventas_diarias = []
        for incremento in range((hasta - desde).days + 1):
            dia = desde + timedelta(days=incremento)
            n, monto = dias.get(dia, (0, CERO))
            ventas_diarias.append({"fecha": dia, "cantidad": n, "total": monto})

        # Agrupar por ID estable, usando el nombre actual del producto.
        unidades = func.sum(VentaPresencialItem.cantidad)
        ranking = self.db.execute(select(Producto.id, Producto.nombre, unidades,
            func.sum(VentaPresencialItem.cantidad * VentaPresencialItem.precio_unitario))
            .join(VentaPresencialItem, VentaPresencialItem.producto_id == Producto.id)
            .join(VentaPresencial, VentaPresencial.id == VentaPresencialItem.venta_id)
            .where(*validas, Producto.comercio_id == comercio_id)
            .group_by(Producto.id, Producto.nombre).order_by(unidades.desc(), Producto.id).limit(10)).all()

        # El período de pedidos se refiere a su CREACIÓN, no a la fecha de cobro o entrega.
        inicio = datetime.combine(desde, time.min, tzinfo=ZONA).astimezone(UTC)
        fin = datetime.combine(hasta + timedelta(days=1), time.min, tzinfo=ZONA).astimezone(UTC)
        rango_pedidos = (Pedido.comercio_id == comercio_id,
                         Pedido.fecha_creacion >= inicio, Pedido.fecha_creacion < fin)
        estados = dict(self.db.execute(select(Pedido.estado, func.count(Pedido.id))
                                     .where(*rango_pedidos).group_by(Pedido.estado)).all())
        clientes, importe = self.db.execute(select(func.count(func.distinct(Pedido.usuario_id)),
            func.coalesce(func.sum(Pedido.total), 0)).where(*rango_pedidos, Pedido.estado == "ENTREGADO")).one()
        entregados = (*rango_pedidos, Pedido.estado == "ENTREGADO")
        recurrentes_por_cliente = select(Pedido.usuario_id).where(*entregados).group_by(Pedido.usuario_id).having(func.count(Pedido.id) >= 2).subquery()
        recurrentes = self.db.scalar(select(func.count()).select_from(recurrentes_por_cliente))
        unidades_online = func.sum(PedidoItem.cantidad)
        ranking_online = self.db.execute(select(Producto.id, Producto.nombre, unidades_online, func.sum(PedidoItem.subtotal))
            .join(PedidoItem, PedidoItem.producto_id == Producto.id).join(Pedido, Pedido.id == PedidoItem.pedido_id)
            .where(*entregados, Producto.comercio_id == comercio_id).group_by(Producto.id, Producto.nombre)
            .order_by(unidades_online.desc(), Producto.id).limit(10)).all()
        abiertos = self.db.scalar(select(func.count(Pedido.id)).where(Pedido.comercio_id == comercio_id,
            Pedido.estado.in_(["PENDIENTE", "PREPARANDO", "LISTO"])))

        # El stock es el saldo ACTUAL; no se intenta reconstruir un inventario histórico.
        activos = (Producto.comercio_id == comercio_id, Producto.estado == "ACTIVO")
        n_activos = self.db.scalar(select(func.count(Producto.id)).where(*activos))
        agotados = self.db.scalar(select(func.count(Producto.id)).where(*activos, Producto.stock == 0))
        bajos = self.db.scalar(select(func.count(Producto.id)).where(*activos,
            Producto.stock > 0, Producto.stock <= umbral_stock))
        alertas = self.db.execute(select(Producto.id, Producto.nombre, Producto.stock)
            .where(*activos, Producto.stock <= umbral_stock)
            .order_by(Producto.stock, Producto.nombre, Producto.id).limit(50)).all()

        return ResumenComercialResponse(
            desde=desde, hasta=hasta, ventas_presenciales=cantidad, ventas_anuladas=anuladas,
            cobros_presenciales=total, ticket_promedio=(total/cantidad).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP) if cantidad else CERO,
            por_medio=medios, cobros_por_dia=ventas_diarias,
            productos_mas_vendidos=[{"producto_id": p, "nombre": n, "unidades": u, "total": t} for p,n,u,t in ranking],
            pedidos_creados=sum(estados.values()), pedidos_entregados=estados.get("ENTREGADO", 0),
            pedidos_cancelados=estados.get("CANCELADO", 0), clientes_atendidos=clientes,
            importe_pedidos_entregados=importe, pedidos_abiertos=abiertos,
            clientes_recurrentes=recurrentes,
            productos_mas_pedidos=[{"producto_id": p, "nombre": n, "unidades": u, "total": t} for p,n,u,t in ranking_online],
            productos_activos=n_activos, productos_agotados=agotados, productos_stock_bajo=bajos,
            umbral_stock=umbral_stock,
            alertas_stock=[{"producto_id": p, "nombre": n, "stock": s} for p,n,s in alertas],
        )
