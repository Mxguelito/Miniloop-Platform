from typing import Annotated, Literal

from pydantic import BaseModel, ConfigDict, StrictBool, StringConstraints, field_validator


class ConfirmacionContratoPiloto(BaseModel):
    model_config = ConfigDict(extra="forbid")
    version: Annotated[str, StringConstraints(min_length=1, max_length=40)]
    sha256: Annotated[str, StringConstraints(pattern=r"^[0-9a-f]{64}$")]
    acepto_simulacion: StrictBool

    @field_validator("acepto_simulacion")
    @classmethod
    def confirmacion_explicita(cls, value: bool) -> Literal[True]:
        if value is not True:
            raise ValueError("Confirmación explícita requerida")
        return True
