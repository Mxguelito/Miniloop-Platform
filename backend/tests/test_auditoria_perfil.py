"""Account profile changes are audited in the same transaction with minimal data."""
from io import BytesIO

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient
from PIL import Image
from sqlalchemy import create_engine, select
from sqlalchemy.orm import Session
from sqlalchemy.pool import StaticPool

from main import app as _app
from controllers.usuario_controller import router
from database import Base, get_db
from dependencies.auth_dependency import get_current_user
from models.auditoria_admin import AuditoriaAdmin
from models.usuario import Usuario
from repositories.usuario_repository import UsuarioRepository
from services import auditoria_admin_service


@pytest.fixture
def entorno():
    engine = create_engine("sqlite://", poolclass=StaticPool, connect_args={"check_same_thread": False})
    Base.metadata.create_all(engine, tables=[Usuario.__table__, AuditoriaAdmin.__table__])
    with Session(engine) as db:
        usuario = Usuario(nombre="Anterior ficticio", email="anterior@example.com", password_hash="NO_COPIAR")
        db.add(usuario)
        db.commit()
        app = FastAPI()
        app.include_router(router)
        app.dependency_overrides[get_db] = lambda: db
        app.dependency_overrides[get_current_user] = lambda: usuario
        with TestClient(app) as c:
            yield db, usuario, c
    engine.dispose()


def test_cambios_sin_identificadores_personales_adicionales(entorno):
    db, usuario, c = entorno
    nuevo = {"nombre": "Nuevo ficticio", "email": "nuevo@example.com"}
    for _ in range(2):
        assert c.put("/usuarios/me", json=nuevo).status_code == 200
    foto = BytesIO()
    Image.new("RGB", (32, 32), "blue").save(foto, format="PNG")
    for _ in range(2):
        assert c.put("/usuarios/me/avatar", files={"archivo": ("foto.png", foto.getvalue(), "image/png")}).status_code == 200
    for _ in range(2):
        assert c.delete("/usuarios/me/avatar").status_code == 200
    items = auditoria_admin_service.consultar_auditoria(db, 25, None, None)["items"]
    assert [e["accion"] for e in items] == [
        "USUARIO_AVATAR_ELIMINADO", "USUARIO_AVATAR_MODIFICADO",
        "USUARIO_EMAIL_MODIFICADO", "USUARIO_NOMBRE_MODIFICADO",
    ]
    assert all(e["actor_id"] == usuario.id and e["objeto_id"] == usuario.id for e in items)
    assert all(v not in str(items) for v in ("Anterior ficticio", "Nuevo ficticio", "anterior@example.com", "nuevo@example.com", "NO_COPIAR"))
    assert all(e.actor_rol_global_evento == "USUARIO" for e in db.scalars(select(AuditoriaAdmin)))


def test_error_auditoria_revierte_perfil(entorno, monkeypatch):
    db, usuario, _ = entorno
    original = auditoria_admin_service.registrar_accion_admin

    def fallar(*args):
        original(*args)
        if args[2] == "USUARIO_EMAIL_MODIFICADO":
            raise RuntimeError("Fallo simulado")

    monkeypatch.setattr(auditoria_admin_service, "registrar_accion_admin", fallar)
    with pytest.raises(RuntimeError):
        UsuarioRepository(db).actualizar_perfil(usuario, "Nuevo ficticio", "nuevo@example.com")
    assert usuario.nombre == "Anterior ficticio"
    assert usuario.email == "anterior@example.com"
    assert list(db.scalars(select(AuditoriaAdmin))) == []
