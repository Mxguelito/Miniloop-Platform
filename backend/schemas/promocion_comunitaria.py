from datetime import date

from pydantic import BaseModel, ConfigDict, Field, StringConstraints
from typing import Annotated

Titulo = Annotated[str, StringConstraints(strip_whitespace=True, min_length=5, max_length=100)]
Condiciones = Annotated[str, StringConstraints(strip_whitespace=True, min_length=10, max_length=500)]


class PromocionCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")
    titulo: Titulo
    condiciones: Condiciones
    desde: date
    hasta: date
    minimo_pedidos: int = Field(default=0, ge=0, le=20)


class PromocionResponse(PromocionCreate):
    model_config = ConfigDict(from_attributes=True)
    comercio_id: int
    publicada: bool
    version: int


class PromocionVisible(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    comercio_id: int
    titulo: str
    condiciones: str
    desde: date
    hasta: date

    minimo_pedidos: int
    version: int
    pedidos_entregados_propios: int | None = None


class SolicitudCanje(BaseModel):
    model_config = ConfigDict(extra="forbid")
    version: int = Field(ge=1)


class CodigoCanje(BaseModel):
    model_config = ConfigDict(extra="forbid")
    codigo: Annotated[str, StringConstraints(strip_whitespace=True, min_length=22, max_length=22, pattern=r"^[A-Za-z0-9_-]+$")]


class CanjeClienteResponse(BaseModel):
    codigo: str
    canjeado: bool


class CanjeComercioResponse(BaseModel):
    titulo: str
    canjeado: bool
