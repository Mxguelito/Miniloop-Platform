from datetime import date, datetime
from decimal import Decimal
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, Field, model_validator, field_validator


MedioPago = Literal["EFECTIVO", "TRANSFERENCIA", "TARJETA", "OTRO"]


class VentaItemCreate(BaseModel):
    producto_id: int = Field(gt=0)
    cantidad: int = Field(gt=0, le=100000)
    precio_unitario: Decimal = Field(gt=0, max_digits=10, decimal_places=2)


class VentaCreate(BaseModel):
    operacion_id: UUID
    medio_pago: MedioPago
    items: list[VentaItemCreate] = Field(min_length=1, max_length=100)
    total_confirmado: Decimal = Field(gt=0, max_digits=12, decimal_places=2)

    @model_validator(mode="after")
    def verificar_items(self):
        if len({i.producto_id for i in self.items}) != len(self.items):
            raise ValueError("No repitas productos; indicá la cantidad total")
        if sum(i.cantidad * i.precio_unitario for i in self.items) != self.total_confirmado:
            raise ValueError("El total no coincide con los productos")
        return self


class VentaAnulacion(BaseModel):
    motivo: str = Field(min_length=5, max_length=300)

    @field_validator("motivo")
    @classmethod
    def limpiar(cls, value):
        if len(value.strip()) < 5:
            raise ValueError("Indicá un motivo")
        return value.strip()


class VentaItemResponse(BaseModel):
    producto_id: int
    nombre: str
    cantidad: int
    precio_unitario: Decimal
    model_config = {"from_attributes": True}


class VentaResponse(BaseModel):
    id: int
    fecha: date
    creado_en: datetime
    medio_pago: MedioPago
    total: Decimal
    anulado_en: datetime | None
    motivo_anulacion: str | None
    items: list[VentaItemResponse]
    model_config = {"from_attributes": True}


class ResumenVentasResponse(BaseModel):
    fecha: date
    cantidad: int
    total_cobrado: Decimal
    por_medio: dict[str, Decimal]
    ventas: list[VentaResponse]
