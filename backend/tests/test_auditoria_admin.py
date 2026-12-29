"""Audit access, pagination, minimization and transactional rollback."""
import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, select
from sqlalchemy.orm import Session
from sqlalchemy.pool import StaticPool

from main import app as _app
from database import Base, get_db
from controllers.control_plataforma_controller import router
from dependencies.auth_dependency import get_current_user
from models.auditoria_admin import AuditoriaAdmin
from models.usuario import Usuario
from models.usuario_consorcio import UsuarioConsorcio
from models.zona import Zona
from schemas.zona import ZonaCreate
from services.auditoria_admin_service import registrar_accion_admin
from services.zona_service import ZonaService
import services.zona_service as zonas


@pytest.fixture
def db():
    engine = create_engine("sqlite://", poolclass=StaticPool, connect_args={"check_same_thread": False})
    Base.metadata.create_all(engine, tables=[Zona.__table__, AuditoriaAdmin.__table__, Usuario.__table__, UsuarioConsorcio.__table__])
    with Session(engine) as session:
        yield session
    engine.dispose()


def test_auditoria_paginada_privada(db):
    db.add(Usuario(id=1, nombre="Actor actual", email="privado@example.test", password_hash="NO_PUBLICAR", rol_global="SUPER_ADMIN"))
    for n in range(1, 4):
        registrar_accion_admin(db, 1, "ZONA_CREAR", n)
    registrar_accion_admin(db, 1, "SOPORTE_RESOLVER", 42)
    db.commit()
    app = FastAPI()
    app.include_router(router)
    app.dependency_overrides[get_db] = lambda: db
    actor = Usuario(id=2, rol_global="USUARIO")
    app.dependency_overrides[get_current_user] = lambda: actor
    with TestClient(app) as c:
        assert c.get("/admin/plataforma/auditoria").status_code == 403
        actor.rol_global = "SUPER_ADMIN"
        r = c.get("/admin/plataforma/auditoria?limite=2")
        assert r.status_code == 200 and r.headers["Cache-Control"] == "private, no-store"
        data = r.json()
        assert [e["id"] for e in data["items"]] == [4, 3]
        assert set(data["items"][0]) == {"id", "actor_id", "accion", "objeto_tipo", "objeto_id", "consorcio_id", "creado_en", "actor_nombre_actual", "actor_rol_global_actual", "actor_rol_global_evento", "actor_rol_consorcio_evento"}
        assert data["items"][0]["actor_nombre_actual"] == "Actor actual"
        assert data["items"][0]["actor_rol_global_actual"] == "SUPER_ADMIN"
        assert data["items"][0]["actor_rol_global_evento"] == "SUPER_ADMIN"
        assert "privado@example.test" not in r.text and "NO_PUBLICAR" not in r.text
        assert data["items"][0]["creado_en"].endswith(("Z", "+00:00"))
        registrar_accion_admin(db, 1, "ZONA_CREAR", 5)
        db.commit()
        r = c.get(f"/admin/plataforma/auditoria?limite=2&antes_de={data['siguiente']}").json()
        assert [e["id"] for e in r["items"]] == [2, 1] and r["siguiente"] is None
        assert len(c.get("/admin/plataforma/auditoria?accion=SOPORTE_RESOLVER").json()["items"]) == 1
        assert c.get("/admin/plataforma/auditoria?accion=OTRA").status_code == 422
        assert c.get("/admin/plataforma/auditoria?limite=101").status_code == 422
        db.get(Usuario, 1).rol_global = "USUARIO"
        db.commit()
        historial = c.get("/admin/plataforma/auditoria?rol_evento=SUPER_ADMIN").json()["items"]
        assert len(historial) == 5
        assert all(e["actor_rol_global_evento"] == "SUPER_ADMIN" and e["actor_rol_global_actual"] == "USUARIO" for e in historial)
        assert c.get("/admin/plataforma/auditoria?rol_evento=USUARIO").json()["items"] == []
        assert c.get("/admin/plataforma/auditoria?rol_evento=INVENTADO").status_code == 422
        # A pre-migration record must never be assigned a current role.
        db.add(AuditoriaAdmin(actor_id=1, accion="ACCESO_CONFIRMADO", objeto_tipo="USUARIO", objeto_id=1))
        db.commit()
        anterior = c.get("/admin/plataforma/auditoria?rol_evento=SIN_REGISTRO").json()["items"]
        assert len(anterior) == 1 and anterior[0]["actor_rol_global_evento"] is None


def test_zona_y_auditoria_atomicamente(db, monkeypatch):
    def fallar(*args):
        raise RuntimeError("Fallo de auditoría simulado")
    monkeypatch.setattr(zonas, "registrar_accion_admin", fallar)
    with pytest.raises(RuntimeError):
        ZonaService(db).crear(ZonaCreate(nombre="Zona prueba"), 1)
    assert list(db.scalars(select(Zona))) == []
    assert list(db.scalars(select(AuditoriaAdmin))) == []
    monkeypatch.setattr(zonas, "registrar_accion_admin", registrar_accion_admin)
    zona = ZonaService(db).crear(ZonaCreate(nombre="Zona prueba"), 1)
    evento = db.scalar(select(AuditoriaAdmin))
    assert (evento.actor_id, evento.accion, evento.objeto_id) == (1, "ZONA_CREAR", zona.id)


def test_auditoria_consorcio_filtro_y_paginacion(db):
    from services.auditoria_admin_service import consultar_auditoria, registrar_accion_consorcio
    db.add_all([Usuario(id=i, nombre=f"Cuenta {i}", email=f"demo{i}@example.test", password_hash="ficticio") for i in (1, 2)])
    db.add_all([UsuarioConsorcio(usuario_id=1, consorcio_id=100, rol="ADMINISTRADOR"),
                UsuarioConsorcio(usuario_id=2, consorcio_id=100, rol="MIEMBRO"),
                UsuarioConsorcio(usuario_id=1, consorcio_id=200, rol="MIEMBRO")])
    db.flush()
    registrar_accion_admin(db, 1, "ACCESO_CONFIRMADO", 1)
    registrar_accion_consorcio(db, 1, "DOCUMENTO_PUBLICADO", 9, 100)
    registrar_accion_consorcio(db, 2, "DOCUMENTO_ELIMINADO", 9, 100)
    registrar_accion_consorcio(db, 1, "DOCUMENTO_PUBLICADO", 10, 200)
    db.commit()
    primera = consultar_auditoria(db, 1, None, None, 100)
    assert [(e["actor_id"], e["consorcio_id"]) for e in primera["items"]] == [(2, 100)]
    assert "actor_nombre_actual" not in primera["items"][0]
    assert "actor_rol_global_evento" not in primera["items"][0]
    assert primera["items"][0]["actor_rol_consorcio_evento"] == "MIEMBRO"
    db.scalar(select(UsuarioConsorcio).where(UsuarioConsorcio.usuario_id==2)).rol = "ADMINISTRADOR"
    db.commit()
    assert consultar_auditoria(db, 1, None, None, 100)["items"] == primera["items"]
    segunda = consultar_auditoria(db, 1, primera["siguiente"], None, 100)
    assert [(e["actor_id"], e["consorcio_id"]) for e in segunda["items"]] == [(1, 100)]
    assert segunda["siguiente"] is None
    assert consultar_auditoria(db, 25, None, None, 100, 2)["items"] == primera["items"]
    assert consultar_auditoria(db, 25, None, "ACCESO_CONFIRMADO", 100)["items"] == []
