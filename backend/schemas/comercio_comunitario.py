from pydantic import BaseModel, Field

from schemas.promocion_comunitaria import PromocionVisible
from schemas.comercio import ComercioResponse
from schemas.zona import ZonaResponse


class ZonaComercialUpdate(BaseModel):
    zona_id: int | None = Field(gt=0)


class ComercioComunitarioResponse(BaseModel):
    es_administrador: bool
    zona: ZonaResponse | None
    zonas_disponibles: list[ZonaResponse]
    comercios: list[ComercioResponse]
    promociones: list[PromocionVisible] = Field(default_factory=list)
