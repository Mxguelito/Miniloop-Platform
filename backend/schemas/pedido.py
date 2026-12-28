from datetime import datetime
from decimal import Decimal
from uuid import UUID

from pydantic import BaseModel, Field

# =========================
# CREAR PEDIDO
# =========================

class PedidoItemCreate(BaseModel):
    producto_id: int
    cantidad: int = Field(gt=0, le=100000)
    precio_unitario: Decimal | None = Field(default=None, gt=0, max_digits=10, decimal_places=2)


class PedidoCreate(BaseModel):
    operacion_id: UUID | None = None

    items: list[PedidoItemCreate] = Field(
        min_length=1, max_length=100
    )

    tipo_entrega: str = "RETIRO"

    destino: str | None = Field(default=None, max_length=255)
    zona_destino_id: int | None = Field(default=None, gt=0)
    costo_delivery_esperado: Decimal | None = Field(default=None, ge=0, max_digits=10, decimal_places=2)


# =========================
# USUARIO DENTRO DEL PEDIDO
# =========================

class UsuarioPedidoResponse(BaseModel):
    id: int
    nombre: str

    model_config = {
        "from_attributes": True
    }


# =========================
# COMERCIO DENTRO DEL PEDIDO
# =========================

class ComercioPedidoResponse(BaseModel):
    id: int
    nombre: str

    model_config = {
        "from_attributes": True
    }


# =========================
# PRODUCTO DENTRO DEL PEDIDO
# =========================

class ProductoPedidoResponse(BaseModel):
    id: int
    nombre: str

    model_config = {
        "from_attributes": True
    }


# =========================
# ITEM DEL PEDIDO
# =========================

class PedidoItemResponse(BaseModel):
    id: int
    producto_id: int
    cantidad: int
    precio_unitario: Decimal
    subtotal: Decimal
    producto: ProductoPedidoResponse

    model_config = {
        "from_attributes": True
    }


# =========================
# PEDIDO - RESPUESTA SIMPLE
# =========================

class PedidoResponse(BaseModel):
    id: int
    usuario_id: int
    comercio_id: int
    estado: str
    tipo_entrega: str
    entrega_id: int | None = None
    total: Decimal
    fecha_creacion: datetime
    usuario: UsuarioPedidoResponse
    comercio: ComercioPedidoResponse

    model_config = {
        "from_attributes": True
    }


# =========================
# PEDIDO - DETALLE COMPLETO
# =========================

class PedidoDetalleResponse(BaseModel):
    id: int
    usuario_id: int
    comercio_id: int
    estado: str
    tipo_entrega: str
    entrega_id: int | None = None
    total: Decimal
    fecha_creacion: datetime
    usuario: UsuarioPedidoResponse
    comercio: ComercioPedidoResponse
    items: list[PedidoItemResponse]

    estado_entrega: str | None = None
    costo_envio: Decimal | None = None

    model_config = {
        "from_attributes": True
    }

# =========================
# CAMBIAR ESTADO
# =========================

class PedidoEstadoUpdate(BaseModel):
    estado: str


class PedidoCancelarComercioRequest(BaseModel):
    motivo: str

# Vitrina privada: solo conteos de las compras de la cuenta.
class PedidoLogrosResponse(BaseModel):
    compras_entregadas: int = Field(ge=0)
    comercios_distintos: int = Field(ge=0)
    retiros: int = Field(ge=0)
    delivery: int = Field(ge=0)
