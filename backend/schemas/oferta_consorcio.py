from typing import Annotated, Literal
from pydantic import BaseModel, ConfigDict, Field, StringConstraints, StrictBool, field_validator


class CrearOferta(BaseModel):
    model_config = ConfigDict(extra="forbid")
    consorcio_id: Annotated[int, Field(strict=True, gt=0)]
    destinatario_id: Annotated[int, Field(strict=True, gt=0)]
    monto_ars: Annotated[int, Field(strict=True, gt=0, le=100000000)]
    simulacion: StrictBool

    @field_validator("simulacion")
    @classmethod
    def confirmar(cls, v):
        if v is not True:
            raise ValueError("Confirmá el envío de prueba")
        return v


class ResolverOferta(BaseModel):
    model_config = ConfigDict(extra="forbid")
    accion: Literal["ACEPTADA", "RECHAZADA"]
    sha256: Annotated[str, StringConstraints(pattern=r"^[0-9a-f]{64}$")]
    simulacion: StrictBool

    @field_validator("simulacion")
    @classmethod
    def confirmar(cls, v):
        if v is not True:
            raise ValueError("Confirmación explícita requerida")
        return v
