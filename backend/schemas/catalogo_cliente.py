from decimal import Decimal

from pydantic import BaseModel, Field


class ProductoCatalogo(BaseModel):
    producto_id: int
    nombre: str
    precio: Decimal
    comercio_id: int
    comercio: str
    categoria: str
    zona: str
    categoria_producto: str | None = None
    presentacion: str | None = None
    descripcion: str | None = None
    foto_version: str | None = None
    comercio_foto_version: str | None = None
    favorito: bool = False
    disponible: bool = True


class CatalogoClienteResponse(BaseModel):
    productos: list[ProductoCatalogo]
    pagina: int
    hay_mas: bool
    categorias: list[str] = Field(default_factory=list)


class CotizacionDelivery(BaseModel):
    disponible: bool
    costo: Decimal
    zona: str | None = None
    zona_id: int | None = None
    motivo: str | None = None
