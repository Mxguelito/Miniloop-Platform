from datetime import date, datetime
from decimal import Decimal
from typing import Annotated, Literal
from pydantic import BaseModel, ConfigDict, Field, StringConstraints

Titulo = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=120)]
Texto = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=1500)]
Nota = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=500)]


class ProyectoCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")
    titulo: Titulo
    descripcion: Texto
    presupuesto: Decimal | None = Field(None, gt=0, max_digits=12, decimal_places=2, allow_inf_nan=False)


class ProyectoCambio(BaseModel):
    model_config = ConfigDict(extra="forbid")
    accion: Literal["AVANZAR", "RETROCEDER", "CANCELAR", "REABRIR"]
    version: int = Field(gt=0)
    nota: Nota


class ProyectoVinculo(BaseModel):
    model_config = ConfigDict(extra="forbid")
    gasto_id: int = Field(gt=0)
    nota: Nota


class ProyectoResponse(BaseModel):
    id: int
    titulo: str
    descripcion: str
    presupuesto: Decimal | None
    etapa: int
    cancelado: bool
    version: int
    creado_en: datetime
    gastos_registrados: Decimal
    cantidad_gastos: int


class ProyectosResponse(BaseModel):
    es_administrador: bool
    items: list[ProyectoResponse]
    siguiente: int | None


class GastoProyectoResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    concepto: str
    monto: Decimal
    fecha: date


class GastosProyectoResponse(BaseModel):
    items: list[GastoProyectoResponse]
    siguiente: int | None


class EventoProyectoResponse(BaseModel):
    id: int
    accion: str
    etapa: int
    nota: str
    gasto_id: int | None
    actor_id: int | None
    actor_nombre_actual: str | None
    creado_en: datetime


class HistorialProyectoResponse(BaseModel):
    items: list[EventoProyectoResponse]
    siguiente: int | None
