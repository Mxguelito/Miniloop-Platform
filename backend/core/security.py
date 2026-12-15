
from datetime import datetime, timedelta, timezone

import jwt
from fastapi import HTTPException, status

from core.config import obtener_configuracion


# Configuración compartida de MiniLoop
config = obtener_configuracion()


def crear_access_token(usuario_id: int) -> str:
    """
    Genera un token JWT para un usuario.
    """

    expiracion = datetime.now(timezone.utc) + timedelta(
        minutes=config.access_token_expire_minutes
    )

    payload = {
        "sub": str(usuario_id),
        "exp": expiracion
    }

    return jwt.encode(
        payload,
        config.secret_key,
        algorithm=config.algorithm
    )


def obtener_usuario_id_desde_token(token: str) -> int:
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

        if usuario_id is None:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Token inválido"
            )

        return int(usuario_id)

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
