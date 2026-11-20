
import pytest
from fastapi import HTTPException

from core.security import (
    crear_access_token,
    obtener_usuario_id_desde_token,
)


def test_token_valido():
    token = crear_access_token(123)

    usuario_id = obtener_usuario_id_desde_token(token)

    assert usuario_id == 123


def test_token_invalido():
    with pytest.raises(HTTPException) as error:
        obtener_usuario_id_desde_token("token_invalido")

    assert error.value.status_code == 401
    assert error.value.detail == "Token inválido"
