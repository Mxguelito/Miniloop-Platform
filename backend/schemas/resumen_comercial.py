from datetime import date
from decimal import Decimal

from pydantic import BaseModel


class CobroDia(BaseModel):
    fecha: date
    cantidad: int
    total: Decimal


class ProductoVendido(BaseModel):
    producto_id: int
    nombre: str
    unidades: int
    total: Decimal


class AlertaStock(BaseModel):
    producto_id: int
    nombre: str
    stock: int


class ResumenComercialResponse(BaseModel):
    desde: date
    hasta: date
    ventas_presenciales: int
    ventas_anuladas: int
    cobros_presenciales: Decimal
    ticket_promedio: Decimal
    por_medio: dict[str, Decimal]
    cobros_por_dia: list[CobroDia]
    productos_mas_vendidos: list[ProductoVendido]
    pedidos_creados: int
    pedidos_entregados: int
    pedidos_cancelados: int
    clientes_atendidos: int
    clientes_recurrentes: int
    productos_mas_pedidos: list[ProductoVendido]
    importe_pedidos_entregados: Decimal
    pedidos_abiertos: int
    productos_activos: int
    productos_agotados: int
    productos_stock_bajo: int
    umbral_stock: int
    alertas_stock: list[AlertaStock]
