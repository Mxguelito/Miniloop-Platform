from decimal import Decimal

#---Pydantic sirve para validaciones en la base de datos---
from pydantic import BaseModel, Field


class ProductoCreate(BaseModel):
    nombre: str = Field(min_length=1, max_length=120)
    precio: Decimal = Field(gt=0, max_digits=10, decimal_places=2)
    stock: int = Field(ge=0, le=2147483647)


class ProductoUpdate(BaseModel):
    stock_esperado: int = Field(ge=0, le=2147483647)
    nombre: str = Field(min_length=1, max_length=120)
    precio: Decimal = Field(gt=0, max_digits=10, decimal_places=2)
    stock: int = Field(ge=0, le=2147483647)


class ProductoResponse(BaseModel):
    id: int
    comercio_id: int
    nombre: str
    precio: Decimal
    stock: int
    estado: str

    model_config = {
        "from_attributes": True
    }