from pydantic import BaseModel, Field


class ValoracionCreate(BaseModel):
    puntuacion: int = Field(strict=True, ge=1, le=5)


class MiValoracionResponse(BaseModel):
    puntuacion: int | None
    puede_valorar: bool


class ResumenValoracionResponse(BaseModel):
    promedio: float | None = None
    compras_valoradas: int | None = None
