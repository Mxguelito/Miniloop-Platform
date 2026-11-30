
from datetime import date
from decimal import Decimal
from typing import Literal

from pydantic import BaseModel, Field


# =========================
# CREAR INGRESO
# =========================

class IngresoCreate(BaseModel):

    concepto: str = Field(
        min_length=1,
        max_length=150
    )

    monto: Decimal = Field(
        gt=0
    )

    fecha: date


# =========================
# INGRESO INDIVIDUAL
# =========================

class IngresoResponse(BaseModel):

    id: int
    consorcio_id: int
    concepto: str
    monto: Decimal
    fecha: date

    model_config = {
        "from_attributes": True
    }


# =========================
# INGRESO AGRUPADO
# =========================

class IngresoAgrupadoResponse(BaseModel):

    tipo: Literal["EXPENSA", "MANUAL"]
    concepto: str
    monto: Decimal


# =========================
# LISTADO DE INGRESOS
# =========================

class IngresosListadoResponse(BaseModel):

    vista: Literal["DETALLADA", "AGRUPADA"]

    total: Decimal

    movimientos: list[IngresoResponse] = Field(
        default_factory=list
    )

    resumen: list[IngresoAgrupadoResponse] = Field(
        default_factory=list
    )
