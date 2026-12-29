from fastapi import APIRouter, Depends, HTTPException, status, UploadFile, File, Response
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
from services.foto_producto_service import FotoProductoService, MAX_BYTES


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
        data=data, actor_id=usuario.id
    )


@router.get(
    "",
    response_model=list[ProductoResponse]
)
def listar_productos(
    comercio_id: int,
    response: Response,
    db: Session = Depends(get_db)
):
    service = ProductoService(db)

    response.headers["Cache-Control"] = "no-store"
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
        data=data, actor_id=usuario.id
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
        producto_id=producto_id, actor_id=usuario.id
    )

@router.put("/{producto_id}/foto", response_model=ProductoResponse)
def subir_foto(comercio_id: int, producto_id: int, archivo: UploadFile = File(...),
               db: Session = Depends(get_db), usuario: Usuario = Depends(get_current_user)):
    if not ComercioRepository(db).es_propietario(comercio_id, usuario.id):
        raise HTTPException(403, "No podés modificar las fotos de este comercio")
    return FotoProductoService(db).guardar(comercio_id, producto_id, usuario.id, archivo.file.read(MAX_BYTES + 1))


@router.delete("/{producto_id}/foto", response_model=ProductoResponse)
def eliminar_foto(comercio_id: int, producto_id: int, db: Session = Depends(get_db),
                  usuario: Usuario = Depends(get_current_user)):
    return FotoProductoService(db).eliminar(comercio_id, producto_id, usuario.id)


@router.get("/{producto_id}/foto")
def consultar_foto(comercio_id: int, producto_id: int, db: Session = Depends(get_db)):
    contenido, version = FotoProductoService(db).obtener(comercio_id, producto_id)
    return Response(content=contenido, media_type="image/webp", headers={
        "Cache-Control": "public, max-age=60, must-revalidate",
        "ETag": f'"{version}"',
        "X-Content-Type-Options": "nosniff",
    })
