"""Verify signed tokens are invalidated in the database, not only in the browser."""
import jwt
import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, select
from sqlalchemy.orm import Session
from sqlalchemy.pool import StaticPool

from main import app as _app
from database import Base, get_db
from controllers.auth_controller import router
from dependencies.auth_dependency import get_current_user
from core.security import crear_access_token, config, obtener_identidad_sesion
from models.usuario import Usuario
from models.auditoria_admin import AuditoriaAdmin
from services.usuario_service import password_hash


def test_revocation_invalidates_old_tokens_and_preserves_other_accounts():
    engine = create_engine("sqlite://", poolclass=StaticPool, connect_args={"check_same_thread": False})
    Base.metadata.create_all(engine, tables=[Usuario.__table__, AuditoriaAdmin.__table__])
    with Session(engine) as db:
        db.add_all([Usuario(id=i, nombre=f"Ficticio {i}", email=f"test{i}@example.com",
                            password_hash=password_hash.hash("PasswordDePrueba1")) for i in (1, 2)])
        db.commit()
    app = FastAPI()
    app.include_router(router)
    def session():
        with Session(engine) as db:
            yield db
    app.dependency_overrides[get_db] = session

    from fastapi import Depends
    @app.get("/protected")
    def protected(user=Depends(get_current_user)):
        return {"id": user.id}

    def headers(token):
        return {"Authorization": f"Bearer {token}"}

    with TestClient(app) as c:
        u1, u2 = crear_access_token(1), crear_access_token(2)
        old = jwt.encode({"sub": "1", "exp": 4102444800}, config.secret_key, algorithm=config.algorithm)
        assert c.get("/protected", headers=headers(old)).status_code == 200
        assert c.get("/protected", headers=headers(u1)).status_code == 200
        assert c.post("/auth/revocar-sesiones", headers=headers(u1)).status_code == 204
        for token in (u1, old):
            assert c.get("/protected", headers=headers(token)).status_code == 401
            assert c.post("/auth/revocar-sesiones", headers=headers(token)).status_code == 401
        assert c.get("/protected", headers=headers(u2)).status_code == 200
        login = c.post("/auth/login", json={"email": "test1@example.com", "password": "PasswordDePrueba1"})
        assert login.status_code == 200
        new = login.json()["access_token"]
        assert obtener_identidad_sesion(new) == (1, 1)
        assert c.get("/protected", headers=headers(new)).status_code == 200
    with Session(engine) as db:
        assert db.get(Usuario, 2).session_version == 0
        events = list(db.scalars(select(AuditoriaAdmin).where(AuditoriaAdmin.accion == "SESIONES_REVOCADAS")))
        assert [(e.actor_id, e.objeto_id) for e in events] == [(1, 1)]
    engine.dispose()


@pytest.mark.parametrize("version", [-1, True, "1", 1.5, None])
def test_invalid_signed_session_version_is_rejected(version):
    from fastapi import HTTPException
    token = jwt.encode({"sub": "1", "exp": 4102444800, "sv": version}, config.secret_key, algorithm=config.algorithm)
    with pytest.raises(HTTPException) as error:
        obtener_identidad_sesion(token)
    assert error.value.status_code == 401


def test_failed_login_signal_does_not_log_credentials(caplog):
    from fastapi import HTTPException
    from unittest.mock import MagicMock, patch
    from controllers.auth_controller import login
    from schemas.auth_schema import LoginRequest
    data = LoginRequest(email="fake@example.com", password="DoNotLogThisPassword")
    db = MagicMock()
    with patch("controllers.auth_controller.UsuarioService") as service:
        service.return_value.login.side_effect = HTTPException(401, "Email o contraseña incorrectos")
        with pytest.raises(HTTPException):
            login(data, db)
    assert "login_not_completed status=401" in caplog.text
    assert data.email not in caplog.text and data.password not in caplog.text
    db.add.assert_not_called()
