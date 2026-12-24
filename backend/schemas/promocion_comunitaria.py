from datetime import date

from pydantic import BaseModel, ConfigDict, StringConstraints
from typing import Annotated

Titulo = Annotated[str, StringConstraints(strip_whitespace=True, min_length=5, max_length=100)]
Condiciones = Annotated[str, StringConstraints(strip_whitespace=True, min_length=10, max_length=500)]


class PromocionCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")
    titulo: Titulo
    condiciones: Condiciones
    desde: date
    hasta: date


class PromocionResponse(PromocionCreate):
    model_config = ConfigDict(from_attributes=True)
    comercio_id: int
    publicada: bool


class PromocionVisible(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    comercio_id: int
    titulo: str
    condiciones: str
    desde: date
    hasta: date
