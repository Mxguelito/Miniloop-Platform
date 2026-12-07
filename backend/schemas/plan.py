
from decimal import Decimal

from pydantic import BaseModel, ConfigDict


class PlanResponse(BaseModel):

    id: int
    codigo: str
    nombre: str
    precio_mensual: Decimal
    moneda: str
    limite_unidades: int
    activo: bool

    model_config = ConfigDict(
        from_attributes=True
    )
