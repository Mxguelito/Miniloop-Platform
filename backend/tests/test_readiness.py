from unittest.mock import Mock

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, text
from sqlalchemy.exc import OperationalError
from sqlalchemy.orm import Session

from database import get_db
from main import app
from services.readiness_service import base_lista, revisiones_esperadas


@pytest.mark.parametrize("versiones,esperado", [
    (None, False),
    ([], False),
    (["anterior"], False),
    (["head", "otra"], False),
    (["head"], True),
])
def test_readiness_revisiones(versiones, esperado):
    assert revisiones_esperadas()
    if versiones and "head" in versiones:
        versiones = [v for v in versiones if v != "head"] + list(revisiones_esperadas())
    engine = create_engine("sqlite:///:memory:")
    try:
        with Session(engine) as db:
            if versiones is not None:
                db.execute(text("CREATE TABLE alembic_version (version_num VARCHAR(32) PRIMARY KEY)"))
                for version in versiones:
                    db.execute(text("INSERT INTO alembic_version VALUES (:v)"), {"v": version})
            assert base_lista(db) is esperado
    finally:
        engine.dispose()


def test_readiness_sin_conexion():
    db = Mock()
    db.connection.side_effect = OperationalError("SELECT", {}, RuntimeError("secreto ficticio"))
    assert base_lista(db) is False


@pytest.mark.parametrize("lista", [True, False])
def test_ready_http_sin_revelar_detalles(monkeypatch, lista):
    monkeypatch.setattr("main.base_lista", lambda db: lista)
    app.dependency_overrides[get_db] = lambda: Mock()
    try:
        with TestClient(app) as client:
            respuesta = client.get("/ready")
            assert respuesta.status_code == (200 if lista else 503)
            assert respuesta.json() == {"status": "ready" if lista else "not_ready"}
            assert respuesta.headers["Cache-Control"] == "no-store"
            assert client.get("/health").json() == {"status": "ok"}
    finally:
        app.dependency_overrides.pop(get_db, None)


def test_cabeceras_de_seguridad_en_api_real():
    with TestClient(app) as client:
        for path in ("/health", "/consorcios/mios", "/ruta-inexistente"):
            respuesta = client.get(path)
            assert "no-store" in respuesta.headers["Cache-Control"]
            assert respuesta.headers["X-Content-Type-Options"] == "nosniff"
            assert respuesta.headers["X-Frame-Options"] == "DENY"
            assert respuesta.headers["Referrer-Policy"] == "no-referrer"
        assert client.get("/consorcios/mios").status_code in (401, 403)
