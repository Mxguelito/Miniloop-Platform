from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel


class SuscripcionResponse(BaseModel):
    id: int
    consorcio_id: int
    plan_id: int
    plan_nombre: str
    estado: str
    precio_contratado: Decimal
    moneda: str
    limite_unidades: int
    fecha_creacion: datetime
    fecha_inicio: datetime | None
    fecha_vencimiento: datetime | None
    vigente: bool
    renovacion_automatica: bool
    contratacion_disponible: bool = False
    simulacion_disponible: bool = False


class CobroSuscripcionResponse(BaseModel):
    id: int
    monto: Decimal
    moneda: str
    fecha_aprobacion: datetime