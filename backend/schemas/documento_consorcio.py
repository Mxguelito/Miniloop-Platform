from datetime import datetime
from typing import Literal
from pydantic import BaseModel, ConfigDict

CategoriaDocumento = Literal["REGLAMENTO", "ACTA", "CIRCULAR", "OTRO"]


class DocumentoResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    titulo: str
    categoria: CategoriaDocumento
    creado_en: datetime
