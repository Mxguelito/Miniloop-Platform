from decimal import Decimal

from pydantic import BaseModel


class ProductoCatalogo(BaseModel):
    producto_id: int
    nombre: str
    precio: Decimal
    comercio_id: int
    comercio: str
    categoria: str
    zona: str


class CatalogoClienteResponse(BaseModel):
    productos: list[ProductoCatalogo]
    pagina: int
    hay_mas: bool


class CotizacionDelivery(BaseModel):
    disponible: bool
    costo: Decimal
    zona: str | None = None
    motivo: str | None = None
