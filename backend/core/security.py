
from datetime import datetime, timedelta, timezone

import jwt
import hmac
from core.admin_mfa import marca_sesion
from fastapi import HTTPException, status

from core.config import obtener_configuracion


# Configuración compartida de AURALOVI
config = obtener_configuracion()


def crear_access_token(usuario_id: int, *, admin_mfa_seed: bytes | None = None, session_version: int = 0) -> str:
    """
    Genera un token JWT para un usuario.
    """

    expiracion = datetime.now(timezone.utc) + timedelta(
        minutes=config.access_token_expire_minutes
    )

    payload = {
        "sub": str(usuario_id),
        "exp": expiracion,
        "sv": session_version
    }

    if admin_mfa_seed is not None:
        payload["admin_mfa"] = marca_sesion(admin_mfa_seed, usuario_id, config.secret_key)

    return jwt.encode(
        payload,
        config.secret_key,
        algorithm=config.algorithm
    )


def obtener_identidad_sesion(token: str) -> tuple[int, int]:
    """
    Valida un token JWT y devuelve el ID del usuario.
    """

    try:
        payload = jwt.decode(
    token,
    config.secret_key,
    algorithms=[config.algorithm],
    options={
        "require": ["sub", "exp"]
    }
)

        usuario_id = payload.get("sub")

        if (not isinstance(usuario_id, str) or not usuario_id.isascii()
                or not usuario_id.isdecimal() or len(usuario_id) > 10
                or not 1 <= int(usuario_id) <= 2147483647
                or str(int(usuario_id)) != usuario_id):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Token inválido"
            )

        version = payload.get("sv", 0)
        if type(version) is not int or not 0 <= version <= 9223372036854775807:
            raise ValueError("Versión de sesión inválida")
        return int(usuario_id), version

    except jwt.ExpiredSignatureError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token expirado"
        )

    except (jwt.InvalidTokenError, ValueError, TypeError):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token inválido"
        )


def obtener_usuario_id_desde_token(token: str) -> int:
    return obtener_identidad_sesion(token)[0]


def token_admin_verificado(token: str, usuario_id: int, seed: bytes) -> bool:
    try:
        payload = jwt.decode(token, config.secret_key, algorithms=[config.algorithm],
                             options={"require": ["sub", "exp", "admin_mfa"]})
        claim = payload["admin_mfa"]
        return (payload["sub"] == str(usuario_id) and isinstance(claim, str)
                and hmac.compare_digest(claim, marca_sesion(seed, usuario_id, config.secret_key)))
    except (jwt.InvalidTokenError, ValueError, TypeError):
        return False
