from datetime import datetime
from typing import Literal, Annotated
from pydantic import BaseModel, ConfigDict, StringConstraints

Categoria = Literal["MANTENIMIENTO", "LIMPIEZA", "SEGURIDAD", "OTRO"]
Estado = Literal["PENDIENTE", "EN_PROCESO", "RESUELTA"]


class SolicitudCreate(BaseModel):
    titulo: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=150)]
    descripcion: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=3000)]
    categoria: Categoria


class SolicitudUpdate(BaseModel):
    estado: Estado
    respuesta: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=3000)]


class SolicitudResponse(SolicitudCreate):
    model_config = ConfigDict(from_attributes=True)
    id: int
    consorcio_id: int
    usuario_id: int
    estado: Estado
    respuesta: str | None
    actualizado_por: int | None
    creado_en: datetime
    actualizado_en: datetime
