from __future__ import annotations
from datetime import date
from decimal import Decimal

from pydantic import BaseModel, Field


class UnidadCuentaResponse(BaseModel):
    unidad_id: int
    identificador: str
    miembros: list[str]
    total_emitido: Decimal
    total_pagado: Decimal
    saldo_pendiente: Decimal
    expensas_pendientes: int
    capital_vencido: Decimal = Decimal("0")
    recargos_pendientes: Decimal = Decimal("0")
    saldo_total: Decimal = Decimal("0")


class CuentasCorrientesResponse(BaseModel):
    es_administrador: bool
    unidades: list[UnidadCuentaResponse]
    total_pendiente: Decimal
    total_pagado: Decimal
    unidades_con_deuda: int
    total_vencido: Decimal = Decimal("0")
    total_recargos: Decimal = Decimal("0")
    saldo_total: Decimal = Decimal("0")


class MovimientoExpensaResponse(BaseModel):
    id: int
    mes: int | None
    anio: int | None
    monto: Decimal
    estado: str
    fecha_pago: date | None
    fecha_vencimiento: date | None = None
    capital_pagado: Decimal = Decimal("0")
    capital_pendiente: Decimal = Decimal("0")

    model_config = {"from_attributes": True}


class CuentaCorrienteDetalleResponse(UnidadCuentaResponse):
    expensas: list[MovimientoExpensaResponse]
    recargos: list[RecargoResponse] = Field(default_factory=list)
    pagos: list[PagoResponse] = Field(default_factory=list)


from typing import Literal
from uuid import UUID
from pydantic import Field, field_validator


class VencimientoRequest(BaseModel):
    mes: int = Field(ge=1, le=12)
    anio: int = Field(ge=2000, le=2100)
    fecha: date


class RecargoRequest(BaseModel):
    unidades: list[int] = Field(min_length=1, max_length=1000)
    tipo: Literal["INTERES", "MULTA"]
    porcentaje: Decimal = Field(gt=0, le=100, decimal_places=2)
    motivo: str = Field(min_length=5, max_length=500)
    total_confirmado: Decimal | None = Field(default=None, ge=0, decimal_places=2)
    huella_previa: str | None = Field(default=None, pattern=r"^[a-f0-9]{64}$")

    @field_validator("motivo")
    @classmethod
    def motivo_valido(cls, value):
        if len(value.strip()) < 5:
            raise ValueError("Indicá el fundamento del recargo")
        return value.strip()


class PagoCuentaRequest(BaseModel):
    importe: Decimal = Field(gt=0, max_digits=12, decimal_places=2)
    operacion_id: UUID


class AnulacionRequest(BaseModel):
    motivo: str = Field(min_length=5, max_length=500)

    @field_validator("motivo")
    @classmethod
    def motivo_valido(cls, value):
        if len(value.strip()) < 5:
            raise ValueError("Indicá el motivo de la corrección")
        return value.strip()


class RecargoResponse(BaseModel):
    id: int
    expensa_id: int
    tipo: str
    periodo: str
    base: Decimal
    porcentaje: Decimal
    monto: Decimal
    monto_pagado: Decimal
    motivo: str
    fecha: date
    anulado_en: date | None
    motivo_anulacion: str | None
    model_config = {"from_attributes": True}


class PagoResponse(BaseModel):
    id: int
    expensa_id: int | None
    recargo_id: int | None
    fecha: date
    monto: Decimal
    model_config = {"from_attributes": True}
