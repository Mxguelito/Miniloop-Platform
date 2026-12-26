"""Validate a fresh PostgreSQL deployment without touching the test schema."""
import os
from decimal import Decimal
from hashlib import sha256
from secrets import token_urlsafe
from pathlib import Path
import subprocess
import sys
from uuid import uuid4

import pytest
from sqlalchemy import create_engine, inspect, text
from sqlalchemy.engine import make_url
from sqlalchemy.orm import Session

from services.readiness_service import base_lista


@pytest.fixture(scope="module")
def base_postgresql_migrada():
    url = os.getenv("TEST_DATABASE_URL")
    if not url:
        pytest.skip("PostgreSQL de integración no configurado")
    origen = make_url(url)
    if origen.get_backend_name() != "postgresql" or origen.database != "miniloop_test":
        pytest.fail("Esta prueba requiere PostgreSQL miniloop_test")

    # The CI PostgreSQL role can create databases. Use a unique, disposable one;
    # no migrations or destructive statements target miniloop_test itself.
    nombre = "miniloop_piloto_" + uuid4().hex
    administracion = create_engine(origen, isolation_level="AUTOCOMMIT")
    creada = False
    destino = None
    try:
        with administracion.connect() as conn:
            conn.execute(text(f'CREATE DATABASE "{nombre}"'))
            creada = True
        url_nueva = origen.set(database=nombre)
        env = dict(os.environ, DATABASE_URL=url_nueva.render_as_string(hide_password=False))
        subprocess.run(
            [sys.executable, "-m", "alembic", "upgrade", "head"],
            cwd=Path(__file__).resolve().parents[1],
            env=env,
            check=True,
            timeout=120,
        )
        destino = create_engine(url_nueva)
        yield destino
    finally:
        if destino is not None:
            destino.dispose()
        try:
            if creada:
                with administracion.connect() as conn:
                    conn.execute(text(f'DROP DATABASE "{nombre}"'))
        finally:
            administracion.dispose()


def test_migracion_desde_base_vacia_postgresql(base_postgresql_migrada):
    with Session(base_postgresql_migrada) as db:
        assert base_lista(db)
        columnas = {c["name"] for c in inspect(db.connection()).get_columns("comercios")}
        assert {"foto_perfil", "foto_perfil_version"} <= columnas
        usuarios = {c["name"] for c in inspect(db.connection()).get_columns("usuarios")}
        assert {"mfa_last_step", "mfa_attempt_window", "mfa_attempt_count"} <= usuarios
        tablas = set(inspect(db.connection()).get_table_names())
        assert {"usuarios", "consorcios", "expensas", "comercios", "productos",
                "pedidos", "valoraciones_comercios", "auditoria_admin", "solicitud_legal", "aceptacion_contrato_piloto"} <= tablas


def test_piloto_consorcio_desde_registro_hasta_primera_unidad(base_postgresql_migrada, monkeypatch):
    from fastapi.testclient import TestClient
    from sqlalchemy import select

    from core.config import obtener_configuracion
    from database import get_db
    from integrations.mercado_pago_client import MercadoPagoClient
    from main import app
    from models.aceptacion_contrato_piloto import AceptacionContratoPiloto
    from models.cobro_suscripcion import CobroSuscripcion
    from models.plan import Plan

    config = obtener_configuracion()
    assert not config.es_produccion
    monkeypatch.setattr(config, "enable_payment_simulation", True)
    monkeypatch.setattr(config, "enable_contract_acceptance_pilot", True)

    def pago_externo_prohibido(*args, **kwargs):
        pytest.fail("El piloto no debe instanciar el cliente de pagos")

    monkeypatch.setattr(MercadoPagoClient, "__init__", pago_externo_prohibido)

    def db_ficticia():
        with Session(base_postgresql_migrada, autoflush=False) as db:
            yield db

    # La única sustitución de dependencia es la base descartable.
    monkeypatch.setattr(app, "dependency_overrides", {get_db: db_ficticia})

    with Session(base_postgresql_migrada) as db:
        db.add(Plan(codigo="piloto_e2e", nombre="Plan piloto",
                    precio_mensual=Decimal("1000.00"), moneda="ARS",
                    limite_unidades=2, activo=True))
        db.commit()

    def respuesta(r, codigo):
        assert r.status_code == codigo, f"HTTP {r.status_code}; esperado {codigo}"
        return r.json()

    with TestClient(app) as c:
        def registrar(nombre, email):
            password = token_urlsafe(24)
            usuario = respuesta(c.post("/usuarios", json={
                "nombre": nombre, "email": email, "password": password,
            }), 201)
            login = respuesta(c.post("/auth/login", json={
                "email": email, "password": password,
            }), 200)
            assert login["usuario"]["id"] == usuario["id"]
            return usuario["id"], {"Authorization": "Bearer " + login["access_token"]}

        assert c.get("/ready").status_code == 200
        administrador, titular = registrar("Admin ficticio", "admin-piloto@example.com")
        _, ajeno = registrar("Externo ficticio", "externo-piloto@example.com")
        consorcio = respuesta(c.post("/consorcios", headers=titular, json={
            "nombre": "Consorcio ficticio", "direccion": "Domicilio de prueba",
            "plan_codigo": "piloto_e2e",
        }), 201)
        assert consorcio["estado"] == "PENDIENTE_PAGO"
        ruta = f"/consorcios/{consorcio['id']}"
        contrato = ruta + "/contrato-piloto"
        suscripcion = ruta + "/suscripcion"
        unidad = ruta + "/unidades"
        pago = suscripcion + "/simular-pago"
        datos_unidad = {"identificador": "TEST-01", "metros_cuadrados": 50}

        inicial = respuesta(c.get(suscripcion, headers=titular), 200)
        assert inicial["estado"] == "PENDIENTE" and not inicial["vigente"]
        assert inicial["simulacion_disponible"]
        assert c.post(unidad, headers=titular, json=datos_unidad).status_code == 402
        assert c.get(contrato).status_code in (401, 403)

        vista = respuesta(c.get(contrato, headers=titular), 200)
        doc = vista["documento"]
        assert vista["aceptacion"] is None
        assert sha256(doc["texto"].encode("utf-8")).hexdigest() == doc["sha256"]
        datos = {"version": doc["version"], "sha256": doc["sha256"],
                 "acepto_simulacion": True}

        assert c.get(ruta, headers=ajeno).status_code == 404
        assert c.get(contrato, headers=ajeno).status_code == 403
        assert c.post(contrato, headers=ajeno, json=datos).status_code == 403
        assert c.get(contrato + "/historial", headers=ajeno).status_code == 403
        assert c.post(pago, headers=ajeno).status_code == 403
        recibo = respuesta(c.post(contrato, headers=titular, json=datos), 201)
        assert recibo["usuario_id"] == administrador and recibo["piloto"]
        assert recibo["texto"] == doc["texto"]
        assert respuesta(c.post(contrato, headers=titular, json=datos), 200) == recibo
        assert respuesta(c.get(contrato, headers=titular), 200)["aceptacion"] == recibo
        assert respuesta(c.get(contrato + "/historial", headers=titular), 200)["items"] == [recibo]
        assert respuesta(c.get(suscripcion, headers=titular), 200) == inicial
        assert c.post(unidad, headers=titular, json=datos_unidad).status_code == 402

        activa = respuesta(c.post(pago, headers=titular), 200)
        assert activa["estado"] == "ACTIVA" and activa["vigente"]
        assert not activa["renovacion_automatica"]
        assert activa["fecha_inicio"] and activa["fecha_vencimiento"]
        detalle = respuesta(c.get(ruta, headers=titular), 200)
        assert detalle["estado"] == "ACTIVO" and detalle["suscripcion_vigente"]
        assert c.post(pago, headers=titular).status_code == 409
        assert respuesta(c.get(suscripcion, headers=titular), 200) == activa
        assert respuesta(c.get(suscripcion + "/cobros", headers=titular), 200) == []

        creada = respuesta(c.post(unidad, headers=titular, json=datos_unidad), 201)
        assert creada["identificador"] == "TEST-01"
        assert respuesta(c.get(unidad, headers=titular), 200) == [creada]
        assert c.get(unidad, headers=ajeno).status_code == 403
        assert c.post(unidad, headers=ajeno, json=datos_unidad).status_code == 403

    with Session(base_postgresql_migrada) as db:
        assert len(list(db.scalars(select(AceptacionContratoPiloto)))) == 1
        assert list(db.scalars(select(CobroSuscripcion))) == []
