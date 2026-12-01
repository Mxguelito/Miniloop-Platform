from datetime import date
from decimal import Decimal

from pydantic import (
    BaseModel,
    Field,
    field_validator
)


class GastoCreate(BaseModel):

    concepto: str = Field(
        min_length=1,
        max_length=150
    )

    monto: Decimal = Field(
        gt=0,
        max_digits=12,
        decimal_places=2
    )

    fecha: date

    # =========================
    # NORMALIZAR CONCEPTO
    # =========================

    @field_validator("concepto", mode="before")
    @classmethod
    def validar_concepto(cls, valor):

        if isinstance(valor, str):
            return valor.strip()

        return valor


class GastoResponse(BaseModel):

    id: int
    consorcio_id: int
    concepto: str
    monto: Decimal
    fecha: date

    tiene_comprobante: bool = False

    model_config = {
        "from_attributes": True
    }