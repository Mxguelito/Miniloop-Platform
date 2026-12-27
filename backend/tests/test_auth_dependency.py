
from unittest.mock import MagicMock, patch

import pytest
from fastapi import HTTPException
from fastapi.security import HTTPAuthorizationCredentials

from dependencies.auth_dependency import (
    get_current_user,
    get_current_super_admin,
)


# CP-AUTH-DEP-01: Usuario activo
def test_usuario_activo():
    db = MagicMock()

    usuario = MagicMock()
    usuario.id = 1
    usuario.estado = "ACTIVO"
    usuario.session_version = 0

    db.query.return_value.filter.return_value.first.return_value = usuario

    credentials = HTTPAuthorizationCredentials(
        scheme="Bearer",
        credentials="token_valido",
    )

    with patch(
        "dependencies.auth_dependency.obtener_identidad_sesion",
        return_value=(1, 0),
    ):
        resultado = get_current_user(credentials, db)

    assert resultado is usuario


# CP-AUTH-DEP-02: Usuario inexistente
def test_usuario_inexistente():
    db = MagicMock()

    db.query.return_value.filter.return_value.first.return_value = None

    credentials = HTTPAuthorizationCredentials(
        scheme="Bearer",
        credentials="token_valido",
    )

    with patch(
        "dependencies.auth_dependency.obtener_identidad_sesion",
        return_value=(1, 0),
    ):
        with pytest.raises(HTTPException) as error:
            get_current_user(credentials, db)

    assert error.value.status_code == 401
    assert error.value.detail == "Usuario no encontrado"


# CP-AUTH-DEP-03: Usuario inactivo
def test_usuario_inactivo():
    db = MagicMock()

    usuario = MagicMock()
    usuario.estado = "INACTIVO"

    db.query.return_value.filter.return_value.first.return_value = usuario

    credentials = HTTPAuthorizationCredentials(
        scheme="Bearer",
        credentials="token_valido",
    )

    with patch(
        "dependencies.auth_dependency.obtener_identidad_sesion",
        return_value=(1, 0),
    ):
        with pytest.raises(HTTPException) as error:
            get_current_user(credentials, db)

    assert error.value.status_code == 403
    assert error.value.detail == "Usuario inactivo"


# CP-AUTH-DEP-04: Super Admin autorizado
def test_super_admin_autorizado():
    usuario = MagicMock()
    usuario.rol_global = "SUPER_ADMIN"

    resultado = get_current_super_admin(usuario)

    assert resultado is usuario


# CP-AUTH-DEP-05: Usuario sin permisos
def test_usuario_sin_permisos():
    usuario = MagicMock()
    usuario.rol_global = "USUARIO"

    with pytest.raises(HTTPException) as error:
        get_current_super_admin(usuario)

    assert error.value.status_code == 403
    assert error.value.detail == "Se requiere permiso de Super Admin"


# CP-AUTH-DEP-06: Token inválido
def test_token_invalido():
    db = MagicMock()

    credentials = HTTPAuthorizationCredentials(
        scheme="Bearer",
        credentials="token_invalido",
    )

    with patch(
        "dependencies.auth_dependency.obtener_identidad_sesion",
        side_effect=HTTPException(
            status_code=401,
            detail="Token inválido",
        ),
    ):
        with pytest.raises(HTTPException) as error:
            get_current_user(credentials, db)

    assert error.value.status_code == 401
    assert error.value.detail == "Token inválido"

    db.query.assert_not_called()
