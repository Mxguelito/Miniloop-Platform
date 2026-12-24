from decimal import Decimal

#---Pydantic sirve para validaciones en la base de datos---
from pydantic import BaseModel, Field, field_validator


class DetallesProducto(BaseModel):
    categoria_producto: str | None = Field(default=None, max_length=60)
    presentacion: str | None = Field(default=None, max_length=80)
    descripcion: str | None = Field(default=None, max_length=500)

    @field_validator("categoria_producto", "presentacion", "descripcion")
    @classmethod
    def limpiar(cls, valor):
        return valor.strip() or None if valor is not None else None


class ProductoCreate(DetallesProducto):
    nombre: str = Field(min_length=1, max_length=120)
    precio: Decimal = Field(gt=0, max_digits=10, decimal_places=2)
    stock: int = Field(ge=0, le=2147483647)


class ProductoUpdate(DetallesProducto):
    stock_esperado: int = Field(ge=0, le=2147483647)
    nombre: str = Field(min_length=1, max_length=120)
    precio: Decimal = Field(gt=0, max_digits=10, decimal_places=2)
    stock: int = Field(ge=0, le=2147483647)


class ProductoResponse(DetallesProducto):
    id: int
    comercio_id: int
    nombre: str
    precio: Decimal
    stock: int
    estado: str
    foto_version: str | None = None

    model_config = {
        "from_attributes": True
    }