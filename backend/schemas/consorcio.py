
from pydantic import BaseModel, Field


class ConsorcioCreate(BaseModel):
    nombre: str
    direccion: str
    zona_id: int | None = Field(default=None, gt=0)
    plan_codigo: str | None = Field(
        default=None,
        min_length=1,
        max_length=30
    )


class ConsorcioResponse(BaseModel):
    id: int
    nombre: str
    direccion: str
    estado: str
    rol: str | None = None
    suscripcion_vigente: bool | None = None

    model_config = {
        "from_attributes": True
    }


class MiembroConsorcioResponse(BaseModel):
    avatar: str | None = None
    id: int
    nombre: str
    email: str
    rol: str
    unidad_id: int | None = None

