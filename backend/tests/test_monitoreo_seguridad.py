from datetime import UTC, datetime, timedelta

from fastapi import FastAPI, HTTPException
import main  # Load the full SQLAlchemy model registry.  # noqa: F401
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, select
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from models.auditoria_admin import AuditoriaAdmin
from models.senal_seguridad import SenalSeguridad
from services import monitoreo_seguridad_service as servicio


def test_clasificacion_no_guarda_ruta_ni_identidad():
    assert servicio.clasificar_respuesta("/auth/login", "POST", 401) == "LOGIN_401"
    assert servicio.clasificar_respuesta("/auth/login", "POST", 403) == "LOGIN_403"
    assert servicio.clasificar_respuesta("/consorcios/{id}", "GET", 403) == "API_403"
    assert servicio.clasificar_respuesta("/auth/login", "POST", 429) == "LOGIN_429"
    assert servicio.clasificar_respuesta(None, "GET", 401) is None
    assert servicio.clasificar_respuesta("/auth/login", "OPTIONS", 403) is None
    assert servicio.clasificar_respuesta("/auth/login", "POST", 200) is None


def test_incremento_y_resumen(monkeypatch):
    engine = create_engine("sqlite://", poolclass=StaticPool, connect_args={"check_same_thread": False})
    for model in (AuditoriaAdmin, SenalSeguridad):
        model.__table__.create(engine)
    factory = sessionmaker(bind=engine)
    monkeypatch.setattr(servicio, "SessionLocal", factory)
    ahora = datetime(2026, 12, 28, 13, 47, tzinfo=UTC)
    servicio.registrar_senal("LOGIN_401", ahora)
    servicio.registrar_senal("LOGIN_401", ahora)
    servicio.registrar_senal("API_403", ahora - timedelta(hours=1))
    servicio.registrar_senal("API_429", ahora - timedelta(days=8))
    with factory() as db:
        db.add(AuditoriaAdmin(actor_id=1, accion="ACCESO_CONFIRMADO", objeto_tipo="USUARIO", objeto_id=1, creado_en=ahora))
        db.add(AuditoriaAdmin(actor_id=1, accion="SESIONES_REVOCADAS", objeto_tipo="USUARIO", objeto_id=1, creado_en=ahora))
        db.commit()
        result = servicio.consultar_monitoreo(db, 24, ahora)
        assert len(result["serie"]) == 24
        assert result["serie"][-1]["login_401"] == 2
        assert result["serie"][-2]["api_403"] == 1
        assert result["totales"]["api_429"] == 0
        assert result["totales"]["accesos_confirmados"] == 1
        assert result["totales"]["sesiones_revocadas"] == 1
        assert len(servicio.consultar_monitoreo(db, 168, ahora)["serie"]) == 168
        assert len(db.scalars(select(SenalSeguridad)).all()) == 3
    engine.dispose()


def test_falla_no_expone_datos(monkeypatch, caplog):
    def fallar():
        raise RuntimeError("dato_confidencial")
    monkeypatch.setattr(servicio, "SessionLocal", fallar)
    servicio.registrar_senal("LOGIN_401")
    assert "security_signal_write_failed" in caplog.text
    assert "dato_confidencial" not in caplog.text


def test_middleware_respuestas_reales(monkeypatch):
    app = FastAPI()
    app.add_middleware(servicio.MonitoreoSeguridadMiddleware)
    eventos = []
    monkeypatch.setattr(servicio, "registrar_senal", eventos.append)

    @app.post("/auth/login")
    def login():
        raise HTTPException(403, "Verificación requerida")

    @app.get("/protegido/{id}")
    def protegido(id: int):
        raise HTTPException(401, "No autenticado")

    with TestClient(app) as client:
        assert client.post("/auth/login?private=abc").status_code == 403
        assert client.get("/protegido/42").status_code == 401
        assert client.get("/no-existe").status_code == 404
    assert eventos == ["LOGIN_403", "API_401"]


def test_umbrales_sin_confundir_mfa():
    engine = create_engine("sqlite://")
    for model in (AuditoriaAdmin, SenalSeguridad):
        model.__table__.create(engine)
    ahora = datetime(2026,12,28,13,47,tzinfo=UTC)
    with sessionmaker(bind=engine)() as db:
        db.add_all([
            SenalSeguridad(hora=servicio.hora_utc(ahora),categoria="LOGIN_403",cantidad=200),
            SenalSeguridad(hora=servicio.hora_utc(ahora),categoria="LOGIN_401",cantidad=20),
            SenalSeguridad(hora=servicio.hora_utc(ahora),categoria="API_429",cantidad=6),
            SenalSeguridad(hora=servicio.hora_utc(ahora),categoria="LOGIN_429",cantidad=4),
            SenalSeguridad(hora=servicio.hora_utc(ahora),categoria="API_403",cantidad=29),
        ])
        db.commit()
        alertas=servicio.consultar_monitoreo(db,24,ahora)["alertas"]
        assert {a["codigo"]:a["cantidad"] for a in alertas}=={"LOGIN_401":20,"HTTP_429":10}
    engine.dispose()
