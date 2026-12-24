from typing import Literal

from fastapi import APIRouter, Depends, Query, Response
from sqlalchemy.orm import Session

from database import get_db
from dependencies.auth_dependency import get_current_user
from models.usuario import Usuario
from schemas.catalogo_cliente import CatalogoClienteResponse, CotizacionDelivery
from services.catalogo_cliente_service import CatalogoClienteService
from services.cotizacion_delivery_service import CotizacionDeliveryService

router = APIRouter(tags=["Catálogo y cotización para clientes"])
Orden = Literal["nombre", "precio_asc", "precio_desc"]


@router.get("/catalogo/productos", response_model=CatalogoClienteResponse)
def catalogo(response: Response, texto: str = Query("", max_length=120),
             orden: Orden = "nombre", pagina: int = Query(1, ge=1, le=1000),
             zona_id: int | None = Query(None, gt=0), categoria: str | None = Query(None, max_length=60), favoritos: bool = False, db: Session = Depends(get_db),
             usuario: Usuario = Depends(get_current_user)):
    response.headers["Cache-Control"] = "private, no-store"
    return CatalogoClienteService(db).buscar(usuario.id, texto, orden, pagina, zona_id=zona_id, categoria=categoria, favoritos=favoritos)


@router.get("/consorcios/{consorcio_id}/catalogo/productos", response_model=CatalogoClienteResponse)
def catalogo_comunidad(consorcio_id: int, response: Response, texto: str = Query("", max_length=120),
                       orden: Orden = "nombre", pagina: int = Query(1, ge=1, le=1000),
                       categoria: str | None = Query(None, max_length=60), favoritos: bool = False, db: Session = Depends(get_db), usuario: Usuario = Depends(get_current_user)):
    response.headers["Cache-Control"] = "private, no-store"
    return CatalogoClienteService(db).buscar(usuario.id, texto, orden, pagina, consorcio_id=consorcio_id, categoria=categoria, favoritos=favoritos)


@router.get("/comercios/{comercio_id}/cotizacion-delivery", response_model=CotizacionDelivery)
def cotizacion(comercio_id: int, response: Response, db: Session = Depends(get_db),
               usuario: Usuario = Depends(get_current_user)):
    response.headers["Cache-Control"] = "private, no-store"
    return CotizacionDeliveryService(db).obtener(comercio_id, usuario.id)


@router.delete("/catalogo/favoritos/inactivos")
def limpiar_favoritos(response: Response, db: Session = Depends(get_db), usuario: Usuario = Depends(get_current_user)):
    response.headers["Cache-Control"] = "private, no-store"
    return CatalogoClienteService(db).limpiar_favoritos_inactivos(usuario.id)


@router.put("/catalogo/favoritos/{producto_id}")
def guardar_favorito(producto_id: int, response: Response, db: Session = Depends(get_db), usuario: Usuario = Depends(get_current_user)):
    response.headers["Cache-Control"] = "private, no-store"
    return CatalogoClienteService(db).cambiar_favorito(usuario.id, producto_id, True)


@router.delete("/catalogo/favoritos/{producto_id}")
def quitar_favorito(producto_id: int, response: Response, db: Session = Depends(get_db), usuario: Usuario = Depends(get_current_user)):
    response.headers["Cache-Control"] = "private, no-store"
    return CatalogoClienteService(db).cambiar_favorito(usuario.id, producto_id, False)
