from datetime import datetime

from pydantic import BaseModel, Field


class IncidenciaEntregaResponse(BaseModel):
    id: int
    entrega_id: int
    usuario_id: int
    tipo: str
    descripcion: str | None
    estado: str
    resolucion: str | None
    fecha_creacion: datetime
    fecha_resolucion: datetime | None
    resuelto_por_id: int | None = None
    nota_resolucion: str | None = None

    model_config = {
        "from_attributes": True
    }


class ResolverIncidenciaRequest(BaseModel):
    resolucion: str = Field(min_length=1, max_length=50)
    nota: str = Field(min_length=1, max_length=1000)
