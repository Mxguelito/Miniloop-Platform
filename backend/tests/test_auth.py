
import pytest
from fastapi import HTTPException
from types import SimpleNamespace
from unittest.mock import Mock

from core.security import obtener_usuario_id_desde_token
from schemas.auth_schema import LoginRequest
from services.usuario_service import UsuarioService, password_hash


# CP-LOGIN-01: Inicio de sesión con credenciales correctas
def test_login_correcto():
    # Simulamos un usuario activo.
    usuario = SimpleNamespace(
        id=123,
        session_version=0,
        email="usuario@miniloop.test",
        password_hash=password_hash.hash("ClaveSegura123"),
        estado="ACTIVO",
    )

    # Simulamos el repositorio para no utilizar PostgreSQL.
    servicio = UsuarioService.__new__(UsuarioService)
    servicio.repository = Mock()
    servicio.repository.buscar_por_email.return_value = usuario

    # Datos ingresados durante el login.
    datos = LoginRequest(
        email="usuario@example.com",
        password="ClaveSegura123",
    )

    # Ejecutamos el método real del servicio.
    resultado = servicio.login(datos)

    # Comprobamos los resultados esperados.
    assert resultado["token_type"] == "bearer"
    assert resultado["usuario"] == usuario
    assert obtener_usuario_id_desde_token(
        resultado["access_token"]
    ) == 123


# CP-LOGIN-02: Inicio de sesión con email inexistente
def test_login_email_inexistente():
    # Simulamos que el usuario no existe.
    servicio = UsuarioService.__new__(UsuarioService)
    servicio.repository = Mock()
    servicio.repository.buscar_por_email.return_value = None

    # Credenciales ingresadas.
    datos = LoginRequest(
        email="inexistente@example.com",
        password="ClaveSegura123",
    )

    # Verificamos que el sistema rechace el acceso.
    with pytest.raises(HTTPException) as error:
        servicio.login(datos)

    assert error.value.status_code == 401
    assert error.value.detail == "Email o contraseña incorrectos"




# CP-LOGIN-03: Inicio de sesión con contraseña incorrecta
def test_login_password_incorrecta():
    # Simulamos un usuario registrado y activo.
    usuario = SimpleNamespace(
        id=123,
        session_version=0,
        email="usuario@example.com",
        password_hash=password_hash.hash("ClaveSegura123"),
        estado="ACTIVO",
    )

    # Simulamos la búsqueda del usuario.
    servicio = UsuarioService.__new__(UsuarioService)
    servicio.repository = Mock()
    servicio.repository.buscar_por_email.return_value = usuario

    # Intentamos ingresar con una contraseña equivocada.
    datos = LoginRequest(
        email="usuario@example.com",
        password="ClaveIncorrecta",
    )

    # Comprobamos que el sistema rechace el acceso.
    with pytest.raises(HTTPException) as error:
        servicio.login(datos)

    assert error.value.status_code == 401
    assert error.value.detail == "Email o contraseña incorrectos"


# CP-LOGIN-04: Inicio de sesión con usuario inactivo
def test_login_usuario_inactivo():
    # Simulamos un usuario con cuenta inactiva.
    usuario = SimpleNamespace(
        id=123,
        session_version=0,
        email="usuario@example.com",
        password_hash=password_hash.hash("ClaveSegura123"),
        estado="INACTIVO",
    )

    # Simulamos la búsqueda del usuario.
    servicio = UsuarioService.__new__(UsuarioService)
    servicio.repository = Mock()
    servicio.repository.buscar_por_email.return_value = usuario

    # Ingresamos las credenciales correctas.
    datos = LoginRequest(
        email="usuario@example.com",
        password="ClaveSegura123",
    )

    # Verificamos que se rechace el acceso.
    with pytest.raises(HTTPException) as error:
        servicio.login(datos)

    assert error.value.status_code == 403
    assert error.value.detail == "Usuario inactivo"


