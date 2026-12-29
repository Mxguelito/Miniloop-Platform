from types import SimpleNamespace
import pytest
import controllers.solicitud_legal_controller as legal
from fastapi import FastAPI
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, select
from sqlalchemy.orm import Session
from sqlalchemy.pool import StaticPool

from main import app as _app
from database import Base, get_db
from controllers.solicitud_legal_controller import router
from dependencies.auth_dependency import get_current_user
from models.auditoria_admin import AuditoriaAdmin
from models.solicitud_legal import SolicitudLegal
from models.usuario import Usuario


@pytest.fixture
def client():
    engine = create_engine("sqlite://", poolclass=StaticPool, connect_args={"check_same_thread": False})
    Base.metadata.create_all(engine, tables=[SolicitudLegal.__table__, AuditoriaAdmin.__table__, Usuario.__table__])
    with Session(engine) as db:
        app = FastAPI()
        app.include_router(router)
        app.dependency_overrides[get_db] = lambda: db
        actor = Usuario(id=1, nombre="Cuenta ficticia", email="admin@example.test", password_hash="ficticio", rol_global="USUARIO")
        db.add(actor)
        db.commit()
        app.dependency_overrides[get_current_user] = lambda: actor
        with TestClient(app) as c:
            yield c, db, actor, app
    engine.dispose()


@pytest.mark.parametrize("production,enabled", [(True, True), (False, False)])
def test_pilot_requires_explicit_enablement(client, monkeypatch, production, enabled):
    c, db, actor, app = client
    monkeypatch.setattr(legal, "obtener_configuracion", lambda: SimpleNamespace(es_produccion=production, enable_legal_request_pilot=enabled))
    assert c.get("/legal/solicitudes/disponibilidad").status_code == 404
    assert c.post("/legal/solicitudes", json={
        "tipo": "ACCESO", "contacto": "demo@example.com", "detalle": "Solicitud ficticia",
    }).status_code == 404


def test_workflow_and_private_audit(client, monkeypatch):
    c, db, actor, app = client
    monkeypatch.setattr(legal, "obtener_configuracion", lambda: SimpleNamespace(es_produccion=False, enable_legal_request_pilot=True))
    disponibilidad = c.get("/legal/solicitudes/disponibilidad")
    assert disponibilidad.status_code == 200 and disponibilidad.json() == {"piloto": True}
    assert disponibilidad.headers["Cache-Control"] == "private, no-store"
    base = "/admin/plataforma/solicitudes-legales"
    assert c.get(base).status_code == 403
    assert c.post("/legal/solicitudes", json={"tipo": "ACCESO", "contacto": "real@invalid.test", "detalle": "Solicitud ficticia"}).status_code == 422
    r = c.post("/legal/solicitudes", json={"tipo": "ACCESO", "contacto": "demo@example.com", "detalle": "Solicitud ficticia"})
    assert r.status_code == 201 and r.json()["piloto"] is True
    assert "contacto" not in r.json() and "detalle" not in r.json()
    assert c.get(base + "/1").status_code == 403
    actor.rol_global = "SUPER_ADMIN"
    db.commit()
    item = c.get(base).json()["items"][0]
    assert item["referencia"] == r.json()["referencia"]
    assert "contacto" not in item and "detalle" not in item
    assert c.get(base + "/1").json()["contacto"] == "demo@example.com"
    assert c.patch(base + "/1", json={"estado_anterior": "RECIBIDA", "estado": "CERRADA"}).status_code == 409
    assert c.patch(base + "/1", json={"estado_anterior": "RECIBIDA", "estado": "EN_REVISION"}).status_code == 200
    assert c.patch(base + "/1", json={"estado_anterior": "RECIBIDA", "estado": "EN_REVISION"}).status_code == 409
    assert c.patch(base + "/1", json={"estado_anterior": "EN_REVISION", "estado": "CERRADA"}).status_code == 200
    assert [a.accion for a in db.scalars(select(AuditoriaAdmin).order_by(AuditoriaAdmin.id))] == [
        "LEGAL_CONSULTAR", "LEGAL_EN_REVISION", "LEGAL_CERRADA",
    ]
