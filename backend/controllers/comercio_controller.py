from fastapi import APIRouter, Depends, status, UploadFile, File, Response, HTTPException
from sqlalchemy.orm import Session

from database import get_db
from dependencies.auth_dependency import get_current_user
from models.usuario import Usuario
from schemas.comercio import (
    ComercioCreate,
    ComercioResponse,
    ComercioDisponibilidadUpdate,
)
from services.comercio_service import ComercioService
from services.foto_comercio_service import FotoComercioService
from services.foto_producto_service import MAX_BYTES
from repositories.comercio_repository import ComercioRepository


router = APIRouter(
    prefix="/comercios",
    tags=["Comercios"]
)


# =========================
# CREAR COMERCIO
# =========================

@router.post(
    "",
    response_model=ComercioResponse,
    status_code=status.HTTP_201_CREATED
)
def crear_comercio(
    data: ComercioCreate,
    db: Session = Depends(get_db),
    usuario: Usuario = Depends(get_current_user)
):
    service = ComercioService(db)

    return service.crear(
        data,
        usuario
    )


# =========================
# LISTAR COMERCIOS
# =========================

@router.get(
    "",
    response_model=list[ComercioResponse]
)
def listar_comercios(
    response: Response,
    db: Session = Depends(get_db)
):
    service = ComercioService(db)

    response.headers["Cache-Control"] = "no-store"
    return service.listar()


# =========================
# MIS COMERCIOS
# =========================

@router.get(
    "/mios",
    response_model=list[ComercioResponse]
)
def listar_mis_comercios(
    response: Response,
    db: Session = Depends(get_db),
    usuario: Usuario = Depends(get_current_user)
):
    service = ComercioService(db)

    response.headers["Cache-Control"] = "private, no-store"
    return service.listar_del_usuario(
        usuario
    )


# =========================
# DISPONIBILIDAD DE PEDIDOS
# =========================

@router.patch(
    "/{comercio_id}/disponibilidad-pedidos",
    response_model=ComercioResponse
)
def actualizar_disponibilidad_pedidos(
    comercio_id: int,
    datos: ComercioDisponibilidadUpdate,
    db: Session = Depends(get_db),
    usuario: Usuario = Depends(get_current_user)
):
    service = ComercioService(db)

    return service.actualizar_disponibilidad_pedidos(
        comercio_id=comercio_id,
        usuario_id=usuario.id,
        disponibilidad_pedidos=datos.disponibilidad_pedidos
    )


# =========================
# OBTENER COMERCIO
# =========================

@router.get(
    "/{comercio_id}",
    response_model=ComercioResponse
)
def obtener_comercio(
    comercio_id: int,
    response: Response,
    db: Session = Depends(get_db)
):
    service = ComercioService(db)

    response.headers["Cache-Control"] = "no-store"
    return service.buscar_por_id(
        comercio_id
    )

@router.put("/{comercio_id}/foto-perfil", response_model=ComercioResponse)
def subir_foto_comercio(comercio_id: int, archivo: UploadFile = File(...),
                        db: Session = Depends(get_db), usuario: Usuario = Depends(get_current_user)):
    if not ComercioRepository(db).es_propietario(comercio_id, usuario.id):
        raise HTTPException(403, "No podés modificar la foto de este comercio")
    return FotoComercioService(db).cambiar(comercio_id, usuario.id, archivo.file.read(MAX_BYTES + 1))


@router.delete("/{comercio_id}/foto-perfil", response_model=ComercioResponse)
def quitar_foto_comercio(comercio_id: int, db: Session = Depends(get_db),
                         usuario: Usuario = Depends(get_current_user)):
    return FotoComercioService(db).cambiar(comercio_id, usuario.id, None)


@router.get("/{comercio_id}/foto-perfil")
def obtener_foto_comercio(comercio_id: int, db: Session = Depends(get_db)):
    contenido, version = FotoComercioService(db).obtener(comercio_id)
    return Response(content=contenido, media_type="image/webp", headers={
        "Cache-Control": "public, max-age=60, must-revalidate",
        "ETag": f'"{version}"',
        "X-Content-Type-Options": "nosniff",
    })
