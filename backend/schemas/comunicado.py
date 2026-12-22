from datetime import datetime
from typing import Literal

CategoriaComunicado = Literal['GENERAL', 'MANTENIMIENTO', 'ASAMBLEA', 'SEGURIDAD', 'EXPENSAS']

from pydantic import (
    BaseModel,
    Field,
    field_validator
)


class ComunicadoCreate(BaseModel):
    categoria: CategoriaComunicado = 'GENERAL'
    importante: bool = False

    titulo: str = Field(
        min_length=1,
        max_length=150
    )

    mensaje: str = Field(
        min_length=1,
        max_length=5000
    )

    # =========================
    # NORMALIZAR CONTENIDO
    # =========================

    @field_validator(
        "titulo",
        "mensaje",
        mode="before"
    )
    @classmethod
    def validar_contenido(cls, valor):

        if isinstance(valor, str):
            return valor.strip()

        return valor


class ComunicadoResponse(BaseModel):

    id: int
    consorcio_id: int
    autor_id: int
    titulo: str
    mensaje: str
    categoria: CategoriaComunicado = 'GENERAL'
    importante: bool = False
    fecha_creacion: datetime

    model_config = {
        "from_attributes": True
    }