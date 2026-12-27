from fastapi import APIRouter, Depends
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

    resultado = service.login(data)
    uid = resultado["usuario"].id
    # Only confirmed authentication, never passwords, email, MFA codes or JWT.
    registrar_accion_admin(db, uid, "ACCESO_CONFIRMADO", uid)
    db.commit()
    return resultado
