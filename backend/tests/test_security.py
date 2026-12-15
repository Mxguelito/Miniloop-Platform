
from datetime import datetime, timedelta, timezone

import jwt
import pytest
from fastapi import HTTPException

from core.security import (
    config,
    crear_access_token,
    obtener_usuario_id_desde_token,
)


# CP-SEC-01: Token válido
def test_token_valido():
    token = crear_access_token(123)

    usuario_id = obtener_usuario_id_desde_token(token)

    assert usuario_id == 123


# CP-SEC-02: Token inválido
def test_token_invalido():
    with pytest.raises(HTTPException) as error:
        obtener_usuario_id_desde_token("token_invalido")

    assert error.value.status_code == 401
    assert error.value.detail == "Token inválido"


# CP-SEC-03: Token expirado
def test_token_expirado():
    token = jwt.encode(
        {
            "sub": "123",
            "exp": datetime.now(timezone.utc)
            - timedelta(minutes=1),
        },
        config.secret_key,
        algorithm=config.algorithm,
    )

    with pytest.raises(HTTPException) as error:
        obtener_usuario_id_desde_token(token)

    assert error.value.status_code == 401
    assert error.value.detail == "Token expirado"


# CP-SEC-04: Token sin identificador de usuario
def test_token_sin_usuario():
    token = jwt.encode(
        {
            "exp": datetime.now(timezone.utc)
            + timedelta(minutes=10),
        },
        config.secret_key,
        algorithm=config.algorithm,
    )

    with pytest.raises(HTTPException) as error:
        obtener_usuario_id_desde_token(token)

    assert error.value.status_code == 401
    assert error.value.detail == "Token inválido"


# CP-SEC-05: Token con identificador incorrecto
def test_token_usuario_invalido():
    token = jwt.encode(
        {
            "sub": "usuario_invalido",
            "exp": datetime.now(timezone.utc)
            + timedelta(minutes=10),
        },
        config.secret_key,
        algorithm=config.algorithm,
    )

    with pytest.raises(HTTPException) as error:
        obtener_usuario_id_desde_token(token)

    assert error.value.status_code == 401
    assert error.value.detail == "Token inválido"


# CP-SEC-06: Token con firma incorrecta
def test_token_firma_incorrecta():
    token = jwt.encode(
        {
            "sub": "123",
            "exp": datetime.now(timezone.utc)
            + timedelta(minutes=10),
        },
        "clave-incorrecta-exclusiva-para-pruebas",
        algorithm=config.algorithm,
    )

    with pytest.raises(HTTPException) as error:
        obtener_usuario_id_desde_token(token)

    assert error.value.status_code == 401
    assert error.value.detail == "Token inválido"


# CP-SEC-07: Token sin expiración
def test_token_sin_expiracion():
    token = jwt.encode(
        {"sub": "123"},
        config.secret_key,
        algorithm=config.algorithm,
    )

    with pytest.raises(HTTPException) as exc:
        obtener_usuario_id_desde_token(token)

    assert exc.value.status_code == 401
