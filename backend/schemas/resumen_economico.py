from decimal import Decimal

from pydantic import BaseModel, Field


# =========================
# RECAUDACIÓN MENSUAL
# =========================

class RecaudacionMensualResponse(BaseModel):
    mes: int
    anio: int

    total_liquidado: Decimal
    total_recaudado: Decimal
    total_pendiente: Decimal

    porcentaje_recaudado: Decimal

    unidades_totales: int
    unidades_pagadas: int
    unidades_pendientes: int


# =========================
# HISTORIAL ECONÓMICO MENSUAL
# =========================

class HistorialEconomicoMensualResponse(BaseModel):
    mes: int
    anio: int

    ingresos: Decimal
    gastos: Decimal
    resultado: Decimal


# =========================
# RESUMEN ECONÓMICO
# =========================

class ResumenEconomicoResponse(BaseModel):
    total_ingresos: Decimal
    total_gastos: Decimal
    saldo: Decimal

    recaudacion: RecaudacionMensualResponse | None = None

    historial: list[HistorialEconomicoMensualResponse] = Field(
        default_factory=list
    )