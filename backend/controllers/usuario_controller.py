from fastapi import APIRouter, Depends, status, UploadFile, File
from services.auditoria_admin_service import registrar_accion_admin
from services.avatar_service import optimizar_avatar, MAX_BYTES
from sqlalchemy.orm import Session

from database import get_db
from schemas.usuario import (
    UsuarioCreate,
    UsuarioResponse,
    UsuarioUpdate,
)
from services.usuario_service import UsuarioService
from dependencies.auth_dependency import (
    get_current_user,
    get_current_super_admin,
)
from models.usuario import Usuario

router = APIRouter(
    prefix="/usuarios",
    tags=["Usuarios"]
)


@router.post(
    "",
    response_model=UsuarioResponse,
    status_code=status.HTTP_201_CREATED
)
def crear_usuario(
    data: UsuarioCreate,
    db: Session = Depends(get_db)
):
    service = UsuarioService(db)
    return service.crear(data)


@router.get(
    "",
    response_model=list[UsuarioResponse]
)
def listar_usuarios(
    db: Session = Depends(get_db),
    admin: Usuario = Depends(get_current_super_admin)
):
    service = UsuarioService(db)
    return service.listar()

# =========================
# VER MI PERFIL
# =========================

@router.get(
    "/me",
    response_model=UsuarioResponse
)
def obtener_mi_perfil(
    usuario: Usuario = Depends(get_current_user)
):
    return usuario

# =========================
# EDITAR MI PERFIL
# =========================

@router.put(
    "/me",
    response_model=UsuarioResponse
)
def actualizar_mi_perfil(
    data: UsuarioUpdate,
    db: Session = Depends(get_db),
    usuario: Usuario = Depends(get_current_user)
):
    service = UsuarioService(db)

    return service.actualizar_perfil(
        usuario,
        data
    )

@router.put("/me/avatar", response_model=UsuarioResponse)
def actualizar_avatar(
    archivo: UploadFile = File(...),
    db: Session = Depends(get_db),
    usuario: Usuario = Depends(get_current_user),
):
    foto = optimizar_avatar(archivo.file.read(MAX_BYTES + 1))
    try:
        if usuario.foto_perfil != foto:
            registrar_accion_admin(db, usuario.id, "USUARIO_AVATAR_MODIFICADO", usuario.id)
            usuario.foto_perfil = foto
        db.commit()
    except Exception:
        db.rollback()
        raise
    db.refresh(usuario)
    return usuario


@router.delete("/me/avatar", response_model=UsuarioResponse)
def eliminar_avatar(
    db: Session = Depends(get_db),
    usuario: Usuario = Depends(get_current_user),
):
    try:
        if usuario.foto_perfil is not None:
            registrar_accion_admin(db, usuario.id, "USUARIO_AVATAR_ELIMINADO", usuario.id)
            usuario.foto_perfil = None
        db.commit()
    except Exception:
        db.rollback()
        raise
    db.refresh(usuario)
    return usuario

