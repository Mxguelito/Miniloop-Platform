from datetime import datetime
from pydantic import BaseModel, ConfigDict


class ComprobanteExpensaResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    expensa_id: int
    usuario_id: int
    tipo_archivo: str
    estado: str
    creado_en: datetime
    revisado_por: int | None
    revisado_en: datetime | None
    motivo_rechazo: str | None
