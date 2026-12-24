from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from database import get_db
from dependencies.auth_dependency import get_current_user
from models.usuario import Usuario
from repositories.comercio_repository import ComercioRepository
from schemas.producto import (
    ProductoCreate,
    ProductoResponse,
    ProductoUpdate,
)
from services.producto_service import ProductoService


router = APIRouter(
    prefix="/comercios/{comercio_id}/productos",
    tags=["Productos"]
)


@router.post(
    "",
    response_model=ProductoResponse,
    status_code=status.HTTP_201_CREATED
)
def crear_producto(
    comercio_id: int,
    data: ProductoCreate,
    db: Session = Depends(get_db),
    usuario: Usuario = Depends(get_current_user)
):
    if not ComercioRepository(db).es_propietario(comercio_id, usuario.id):
        raise HTTPException(403, "No podés modificar los productos de este comercio")
    service = ProductoService(db)

    return service.crear(
        comercio_id=comercio_id,
        data=data
    )


@router.get(
    "",
    response_model=list[ProductoResponse]
)
def listar_productos(
    comercio_id: int,
    db: Session = Depends(get_db)
):
    service = ProductoService(db)

    return service.listar_por_comercio(
        comercio_id
    )


@router.put(
    "/{producto_id}",
    response_model=ProductoResponse
)
def actualizar_producto(
    comercio_id: int,
    producto_id: int,
    data: ProductoUpdate,
    db: Session = Depends(get_db),
    usuario: Usuario = Depends(get_current_user)
):
    if not ComercioRepository(db).es_propietario(comercio_id, usuario.id):
        raise HTTPException(403, "No podés modificar los productos de este comercio")
    service = ProductoService(db)

    return service.actualizar(
        comercio_id=comercio_id,
        producto_id=producto_id,
        data=data
    )


@router.patch(
    "/{producto_id}/desactivar",
    response_model=ProductoResponse
)
def desactivar_producto(
    comercio_id: int,
    producto_id: int,
    db: Session = Depends(get_db),
    usuario: Usuario = Depends(get_current_user)
):
    if not ComercioRepository(db).es_propietario(comercio_id, usuario.id):
        raise HTTPException(403, "No podés modificar los productos de este comercio")
    service = ProductoService(db)

    return service.desactivar(
        comercio_id=comercio_id,
        producto_id=producto_id
    )