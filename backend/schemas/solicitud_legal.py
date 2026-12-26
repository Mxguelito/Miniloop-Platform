"""Contract for the isolated, fictional legal-request pilot."""
from enum import StrEnum
from typing import Annotated

from pydantic import BaseModel, ConfigDict, StringConstraints, field_validator


class TipoSolicitud(StrEnum):
    ACCESO = "ACCESO"
    RECTIFICACION = "RECTIFICACION"
    SUPRESION = "SUPRESION"
    BAJA = "BAJA"
    ARREPENTIMIENTO = "ARREPENTIMIENTO"
    RECLAMO = "RECLAMO"


class EstadoSolicitud(StrEnum):
    RECIBIDA = "RECIBIDA"
    EN_REVISION = "EN_REVISION"
    CERRADA = "CERRADA"


TRANSICIONES = {
    EstadoSolicitud.RECIBIDA: frozenset({EstadoSolicitud.EN_REVISION}),
    EstadoSolicitud.EN_REVISION: frozenset({EstadoSolicitud.CERRADA}),
    EstadoSolicitud.CERRADA: frozenset(),
}


class SolicitudLegalCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")
    tipo: TipoSolicitud
    contacto: Annotated[str, StringConstraints(strip_whitespace=True, max_length=100,
        pattern=r"^[a-zA-Z0-9._+-]+@example\.(com|net|org)$")]
    detalle: Annotated[str, StringConstraints(strip_whitespace=True, min_length=10, max_length=500)]

    @field_validator("detalle")
    @classmethod
    def sin_controles(cls, value: str) -> str:
        if any(ord(c) < 32 and c != "\n" for c in value):
            raise ValueError("El texto contiene caracteres de control")
        return value


class SolicitudLegalCambio(BaseModel):
    model_config = ConfigDict(extra="forbid")
    estado_anterior: EstadoSolicitud
    estado: EstadoSolicitud
