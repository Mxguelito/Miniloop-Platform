from types import SimpleNamespace

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, select
from sqlalchemy.orm import Session
from sqlalchemy.pool import StaticPool

from main import app as _app
from database import Base, get_db
from dependencies.auth_dependency import get_current_user
from models.aceptacion_contrato_piloto import AceptacionContratoPiloto
from models.consorcio import Consorcio
from models.unidad import Unidad
from models.usuario import Usuario
from models.usuario_consorcio import UsuarioConsorcio
import controllers.contrato_piloto_controller as contrato


@pytest.fixture
def piloto(monkeypatch):
    engine = create_engine("sqlite://", poolclass=StaticPool, connect_args={"check_same_thread": False})
    Base.metadata.create_all(engine, tables=[
        Usuario.__table__, Consorcio.__table__, Unidad.__table__, UsuarioConsorcio.__table__, AceptacionContratoPiloto.__table__,
    ])
    with Session(engine) as db:
        db.add_all([
            Usuario(id=1, nombre="Demo uno", email="uno@example.com", password_hash="demo", estado="ACTIVO"),
            Usuario(id=2, nombre="Demo dos", email="dos@example.com", password_hash="demo", estado="ACTIVO"),
            Usuario(id=3, nombre="Demo tres", email="tres@example.com", password_hash="demo", estado="ACTIVO"),
            Consorcio(id=1, nombre="Ficticio A", direccion="Simulada"),
            Consorcio(id=2, nombre="Ficticio B", direccion="Simulada"),
        ])
        db.flush()
        db.add_all([
            UsuarioConsorcio(usuario_id=1, consorcio_id=1, rol="ADMINISTRADOR"),
            UsuarioConsorcio(usuario_id=2, consorcio_id=2, rol="ADMINISTRADOR"),
            UsuarioConsorcio(usuario_id=2, consorcio_id=1, rol="MIEMBRO"),
            UsuarioConsorcio(usuario_id=3, consorcio_id=1, rol="ADMINISTRADOR"),
        ])
        db.commit()
        app = FastAPI()
        app.include_router(contrato.router)
        app.dependency_overrides[get_db] = lambda: db
        actor = SimpleNamespace(id=1)
        app.dependency_overrides[get_current_user] = lambda: actor
        config = SimpleNamespace(es_produccion=False, enable_contract_acceptance_pilot=True)
        monkeypatch.setattr(contrato, "obtener_configuracion", lambda: config)
        with TestClient(app) as c:
            yield c, db, actor, config
    engine.dispose()


def test_scope_version_and_idempotent_acceptance(piloto):
    c, db, actor, config = piloto
    url = "/consorcios/1/contrato-piloto"
    r = c.get(url)
    assert r.status_code == 200 and r.headers["Cache-Control"] == "private, no-store"
    doc = r.json()["documento"]
    assert r.json()["aceptacion"] is None
    confirmacion = {"version": doc["version"], "sha256": doc["sha256"], "acepto_simulacion": True}
    assert c.post(url, json={**confirmacion, "acepto_simulacion": False}).status_code == 422
    assert c.post(url, json={**confirmacion, "sha256": "0" * 64}).status_code == 409
    assert c.post("/consorcios/2/contrato-piloto", json=confirmacion).status_code == 403
    actor.id = 2
    assert c.get(url).status_code == 403
    assert c.get(url + "/historial").status_code == 403
    assert c.post(url, json=confirmacion).status_code == 403
    actor.id = 1
    r = c.post(url, json=confirmacion)
    assert r.status_code == 201
    recibo = r.json()
    assert recibo["piloto"] and recibo["texto"] == doc["texto"] and recibo["usuario_id"] == 1
    assert recibo["creado_en"].endswith(("+00:00", "Z"))
    assert c.post(url, json=confirmacion).json() == recibo
    assert c.get(url).json()["aceptacion"] == recibo
    assert c.get(url + "/historial").json()["items"] == [recibo]
    actor.id = 3
    assert c.get(url).json()["aceptacion"] is None
    assert c.get(url + "/historial").json()["items"] == []
    assert len(list(db.scalars(select(AceptacionContratoPiloto)))) == 1


def test_production_and_disabled_pilot(piloto):
    c, db, actor, config = piloto
    url = "/consorcios/1/contrato-piloto"
    doc = contrato.documento_actual()
    datos = {"version": doc["version"], "sha256": doc["sha256"], "acepto_simulacion": True}
    for produccion, habilitado in [(True, True), (False, False)]:
        config.es_produccion = produccion
        config.enable_contract_acceptance_pilot = habilitado
        assert c.get(url).status_code == 404
        assert c.post(url, json=datos).status_code == 404
        assert c.get(url + "/historial").status_code == 404
    assert list(db.scalars(select(AceptacionContratoPiloto))) == []
