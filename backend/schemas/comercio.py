from typing import Annotated
from pydantic import BaseModel, Field, StringConstraints


class ComercioCreate(BaseModel):
    nombre: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=120)]
    categoria: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=80)]
    direccion: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=200)]
    zona_id: int = Field(gt=0)


class ComercioResponse(BaseModel):
    id: int
    nombre: str
    categoria: str
    direccion: str
    zona_id: int | None
    estado: str
    disponibilidad_pedidos: str
    foto_perfil_version: str | None = None

    model_config = {
        "from_attributes": True
    }


class ComercioDisponibilidadUpdate(BaseModel):
    disponibilidad_pedidos: str