import logging

from fastapi import APIRouter, Depends, HTTPException, Response
from sqlalchemy import update
from dependencies.auth_dependency import get_current_user
from models.usuario import Usuario
from sqlalchemy.orm import Session

from database import get_db
from schemas.auth_schema import LoginRequest, LoginResponse
from services.usuario_service import UsuarioService
from services.auditoria_admin_service import registrar_accion_admin


router = APIRouter(
    prefix="/auth",
    tags=["Auth"]
)


@router.post(
    "/login",
    response_model=LoginResponse
)
def login(
    data: LoginRequest,
    db: Session = Depends(get_db)
):
    service = UsuarioService(db)

    try:
        resultado = service.login(data)
    except HTTPException as exc:
        if exc.status_code in (401, 403, 429):
            # No account identity, credential, request body or token in the signal.
            logging.getLogger("miniloop.security").warning(
                "login_not_completed status=%s", exc.status_code
            )
        raise
    uid = resultado["usuario"].id
    # Only confirmed authentication, never passwords, email, MFA codes or JWT.
    registrar_accion_admin(db, uid, "ACCESO_CONFIRMADO", uid)
    db.commit()
    return resultado


@router.post("/revocar-sesiones", status_code=204)
def revocar_sesiones(
    usuario: Usuario = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    # Only the signed-in account; compare-and-increment prevents stale requests
    # from revoking a newly established generation.
    result = db.execute(
        update(Usuario)
        .where(Usuario.id == usuario.id, Usuario.session_version == usuario.session_version)
        .values(session_version=Usuario.session_version + 1)
    )
    if result.rowcount != 1:
        db.rollback()
        raise HTTPException(401, "La sesión ya no está activa.")
    registrar_accion_admin(db, usuario.id, "SESIONES_REVOCADAS", usuario.id)
    db.commit()
    return Response(status_code=204)
