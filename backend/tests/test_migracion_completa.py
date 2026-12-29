"""Validate a fresh PostgreSQL deployment without touching the test schema."""
import os
import re
import shutil
from tempfile import TemporaryDirectory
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


@pytest.fixture
def base_postgresql_migrada():
    url = os.getenv("TEST_DATABASE_URL")
    if not url:
        pytest.skip("PostgreSQL de integración no configurado")
    origen = make_url(url)
    if (origen.get_backend_name() != "postgresql" or origen.database != "miniloop_test"
            or origen.host not in {"localhost", "127.0.0.1", "::1"} or origen.query):
        pytest.fail("Esta prueba requiere PostgreSQL local miniloop_test sin parámetros adicionales")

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
        columnas_audit = {c["name"] for c in inspect(db.connection()).get_columns("auditoria_admin")}
        assert {"actor_rol_global_evento", "actor_rol_consorcio_evento"} <= columnas_audit
        indices_audit = {i["name"] for i in inspect(db.connection()).get_indexes("auditoria_admin")}
        assert {"ix_auditoria_admin_actor_id_id", "ix_auditoria_admin_consorcio_id_id", "ix_auditoria_admin_rol_evento_id"} <= indices_audit
        tablas = set(inspect(db.connection()).get_table_names())
        assert {"usuarios", "consorcios", "expensas", "comercios", "productos",
                "pedidos", "valoraciones_comercios", "auditoria_admin", "solicitud_legal", "aceptacion_contrato_piloto", "eventos_documento_consorcio", "ofertas_consorcio", "senal_seguridad"} <= tablas


def test_senales_concurrentes_postgresql(base_postgresql_migrada, monkeypatch):
    from concurrent.futures import ThreadPoolExecutor
    from datetime import UTC, datetime
    from sqlalchemy.orm import sessionmaker
    from services import monitoreo_seguridad_service as monitor

    factory = sessionmaker(bind=base_postgresql_migrada)
    monkeypatch.setattr(monitor, "SessionLocal", factory)
    ahora = datetime.now(UTC)
    with ThreadPoolExecutor(max_workers=4) as workers:
        list(workers.map(lambda _: monitor.registrar_senal("LOGIN_401", ahora), range(32)))
    with factory() as db:
        resultado = monitor.consultar_monitoreo(db, 24, ahora)
        assert resultado["totales"]["login_401"] == 32
        assert resultado["serie"][-1]["login_401"] == 32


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

    # Both domain and telemetry sessions must target the same disposable DB.
    from services import monitoreo_seguridad_service
    from sqlalchemy.orm import sessionmaker
    monkeypatch.setattr(monitoreo_seguridad_service, "SessionLocal", sessionmaker(bind=base_postgresql_migrada))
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
        ajeno_id, ajeno = registrar("Externo ficticio", "externo-piloto@example.com")
        miembro_id, miembro = registrar("Miembro ficticio", "miembro-piloto@example.com")
        consorcio = respuesta(c.post("/consorcios", headers=titular, json={
            "nombre": "Consorcio ficticio", "direccion": "Domicilio de prueba",
            "plan_codigo": "piloto_e2e",
        }), 201)
        assert consorcio["estado"] == "PENDIENTE_PAGO"
        ruta = f"/consorcios/{consorcio['id']}"
        contrato = ruta + "/contrato-piloto"
        suscripcion = ruta + "/suscripcion"
        unidad = ruta + "/unidades"
        documentos = ruta + "/documentos"
        with Session(base_postgresql_migrada) as db:
            from repositories.consorcio_repository import ConsorcioRepository
            ConsorcioRepository(db).agregar_miembro(consorcio["id"], miembro_id)
        pdf = ("acta.pdf", b"%PDF-1.4\n%%EOF", "application/pdf")
        campos = {"titulo": "Acta ficticia", "categoria": "ACTA"}
        assert respuesta(c.get(documentos, headers=miembro), 200) == []
        assert respuesta(c.get(documentos + "/historial", headers=titular), 200) == {"items": [], "siguiente": None}
        assert c.get(documentos, headers=ajeno).status_code == 403
        assert c.get(documentos + "/historial", headers=miembro).status_code == 403
        assert c.post(documentos, headers=titular, data=campos, files={"archivo": pdf}).status_code == 402
        pago = suscripcion + "/simular-pago"
        datos_unidad = {"identificador": "TEST-01", "metros_cuadrados": 50}

        inicial = respuesta(c.get(suscripcion, headers=titular), 200)
        assert inicial["estado"] == "PENDIENTE" and not inicial["vigente"]
        assert inicial["simulacion_disponible"]
        assert c.post(unidad, headers=titular, json=datos_unidad).status_code == 402
        assert c.get(contrato).status_code in (401, 403)

        # The individual offer is not the subscription or the legacy pilot.
        from models.usuario import Usuario
        super_id, plataforma = registrar("Super ficticio", "super-piloto@example.com")
        monkeypatch.setattr(config, "admin_mfa_required", False)
        with Session(base_postgresql_migrada) as db:
            db.get(Usuario, super_id).rol_global = "SUPER_ADMIN"
            db.commit()
        gestor = "/admin/contratos"
        ofertas = ruta + "/contratos"
        destinos = respuesta(c.get(gestor + "/destinatarios", headers=plataforma), 200)
        assert any(d["usuario_id"] == administrador and d["consorcio_id"] == consorcio["id"] for d in destinos["items"])
        assert c.get(gestor, headers=titular).status_code == 403
        assert c.get(ofertas, headers=miembro).status_code == 403
        assert c.get(ofertas, headers=ajeno).status_code == 403
        propuesta = {"consorcio_id": consorcio["id"], "destinatario_id": administrador,
                     "monto_ars": 320000, "simulacion": True}
        assert c.post(gestor, headers=plataforma, json={**propuesta, "simulacion": False}).status_code == 422
        assert c.post(gestor, headers=plataforma, json={**propuesta, "destinatario_id": miembro_id}).status_code == 422
        enviada = respuesta(c.post(gestor, headers=plataforma, json=propuesta), 201)
        assert enviada["monto_ars"] == 320000 and enviada["emisor_id"] == super_id
        assert enviada["estado"] == "ENVIADA" and enviada["simulacion"]
        assert sha256(enviada["texto"].encode("utf-8")).hexdigest() == enviada["sha256"]
        assert respuesta(c.get(ofertas, headers=titular), 200)["items"] == [enviada]
        assert c.post(gestor, headers=plataforma, json=propuesta).status_code == 409
        resolver = f"{ofertas}/{enviada['id']}/resolver"
        decision = {"accion": "ACEPTADA", "sha256": enviada["sha256"], "simulacion": True}
        assert c.post(resolver, headers=ajeno, json=decision).status_code == 403
        assert c.post(resolver, headers=titular, json={**decision, "sha256": "0"*64}).status_code == 409
        assert c.post(resolver, headers=titular, json={**decision, "simulacion": False}).status_code == 422
        aceptada = respuesta(c.post(resolver, headers=titular, json=decision), 200)
        assert aceptada["estado"] == "ACEPTADA" and aceptada["resuelto_por"] == administrador
        assert aceptada["resuelto_en"] and aceptada["texto"] == enviada["texto"]
        assert respuesta(c.post(resolver, headers=titular, json=decision), 200) == aceptada
        assert c.post(resolver, headers=titular, json={**decision, "accion": "RECHAZADA"}).status_code == 409
        assert c.post(f"{gestor}/{enviada['id']}/retirar", headers=plataforma).status_code == 409
        segunda = respuesta(c.post(gestor, headers=plataforma, json={**propuesta, "monto_ars": 315000}), 201)
        rechazada = respuesta(c.post(f"{ofertas}/{segunda['id']}/resolver", headers=titular,
                                     json={**decision, "accion": "RECHAZADA", "sha256": segunda["sha256"]}), 200)
        assert rechazada["estado"] == "RECHAZADA"
        tercera = respuesta(c.post(gestor, headers=plataforma, json=propuesta), 201)
        retirada = respuesta(c.post(f"{gestor}/{tercera['id']}/retirar", headers=plataforma), 200)
        assert retirada["estado"] == "RETIRADA" and retirada["resuelto_por"] == super_id
        assert respuesta(c.get(ofertas, headers=titular), 200)["items"] == [retirada, rechazada, aceptada]
        assert respuesta(c.get(suscripcion, headers=titular), 200) == inicial
        monkeypatch.setattr(config, "enable_contract_acceptance_pilot", False)
        assert c.get(gestor, headers=plataforma).status_code == 404
        assert c.get(ofertas, headers=titular).status_code == 404
        monkeypatch.setattr(config, "enable_contract_acceptance_pilot", True)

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

        doc_publicado = respuesta(c.post(documentos, headers=titular, data=campos, files={"archivo": pdf}), 201)
        archivo_ruta = f"{documentos}/{doc_publicado['id']}/archivo"
        assert respuesta(c.get(documentos, headers=miembro), 200) == [doc_publicado]
        assert c.get(archivo_ruta, headers=miembro).content == pdf[1]
        assert c.get(archivo_ruta, headers=ajeno).status_code == 403
        assert c.post(documentos, headers=miembro, data=campos, files={"archivo": pdf}).status_code == 403
        assert c.delete(f"{documentos}/{doc_publicado['id']}", headers=miembro).status_code == 403
        assert c.get(documentos + "/historial", headers=ajeno).status_code == 403
        historial = respuesta(c.get(documentos + "/historial", headers=titular), 200)
        evento = historial["items"][0]
        assert evento["actor_id"] == administrador and evento["accion"] == "PUBLICADO"
        assert evento["documento_id"] == doc_publicado["id"]
        otro = respuesta(c.post("/consorcios", headers=ajeno, json={
            "nombre": "Consorcio externo ficticio", "direccion": "Otro domicilio de prueba",
            "plan_codigo": "piloto_e2e",
        }), 201)
        assert respuesta(c.get(f"/consorcios/{otro['id']}/documentos/historial", headers=ajeno), 200)["items"] == []
        assert c.get(documentos + "/historial", headers=ajeno).status_code == 403
        assert c.delete(f"{documentos}/{doc_publicado['id']}", headers=titular).status_code == 204
        assert c.delete(f"{documentos}/{doc_publicado['id']}", headers=titular).status_code == 404
        eventos = respuesta(c.get(documentos + "/historial", headers=titular), 200)["items"]
        assert [e["accion"] for e in eventos] == ["ELIMINADO", "PUBLICADO"]
        assert respuesta(c.get(documentos + "/historial", headers=titular, params={"antes": eventos[0]["id"]}), 200)["items"] == [evento]
        assert c.get(archivo_ruta, headers=miembro).status_code == 404
        conservado = respuesta(c.post(documentos, headers=titular, data=campos, files={"archivo": pdf}), 201)
        # Expire a fictional subscription, without invoking a payment provider.
        from models.suscripcion import Suscripcion
        from datetime import datetime, timedelta, timezone
        with Session(base_postgresql_migrada) as db:
            subs = db.scalar(select(Suscripcion).where(Suscripcion.consorcio_id == consorcio["id"]))
            subs.fecha_inicio = datetime.now(timezone.utc) - timedelta(days=2)
            subs.fecha_vencimiento = datetime.now(timezone.utc) - timedelta(days=1)
            db.commit()
        assert respuesta(c.get(documentos, headers=miembro), 200) == [conservado]
        assert c.get(f"{documentos}/{conservado['id']}/archivo", headers=miembro).content == pdf[1]
        assert respuesta(c.get(documentos + "/historial", headers=titular), 200)["items"][0]["accion"] == "PUBLICADO"
        assert c.post(documentos, headers=titular, data=campos, files={"archivo": pdf}).status_code == 402
        assert c.delete(f"{documentos}/{conservado['id']}", headers=titular).status_code == 402
        # Scoped audit remains readable even with expired subscription.
        auditoria = ruta + "/auditoria"
        global_audit = "/admin/plataforma/auditoria"
        registro = respuesta(c.get(auditoria, headers=titular), 200)
        assert registro["items"] and all(e["consorcio_id"] == consorcio["id"] for e in registro["items"])
        assert len([e for e in registro["items"] if e["accion"] == "DOCUMENTO_ELIMINADO"]) == 1
        assert len([e for e in registro["items"] if e["accion"] == "PROPUESTA_PILOTO_ACEPTADA"]) == 1
        assert c.get(auditoria, headers=miembro).status_code == 403
        assert c.get(auditoria, headers=ajeno).status_code == 403
        # The unrelated consortium now has its own creation event, but no activity from the first.
        otros_eventos = respuesta(c.get(f"/consorcios/{otro['id']}/auditoria", headers=ajeno), 200)["items"]
        assert [(e["accion"], e["actor_id"], e["consorcio_id"], e["objeto_id"]) for e in otros_eventos] == [
            ("CONSORCIO_CREADO", ajeno_id, otro["id"], otro["id"]),
        ]
        alta = respuesta(c.get(auditoria, headers=titular, params={"accion": "CONSORCIO_CREADO"}), 200)["items"]
        assert [(e["actor_id"], e["consorcio_id"], e["objeto_id"]) for e in alta] == [
            (administrador, consorcio["id"], consorcio["id"]),
        ]
        assert alta[0]["actor_rol_consorcio_evento"] == "ADMINISTRADOR"
        assert "actor_rol_global_evento" not in alta[0]
        assert c.get(auditoria, headers=titular, params={"accion": "ACCESO_CONFIRMADO"}).status_code == 422
        accesos = respuesta(c.get(global_audit, headers=plataforma, params={"accion": "ACCESO_CONFIRMADO", "actor_id": administrador}), 200)["items"]
        assert len(accesos) == 1 and accesos[0]["actor_id"] == administrador and accesos[0]["consorcio_id"] is None
        assert accesos[0]["actor_rol_global_evento"] == "USUARIO"
        assert c.get(global_audit, headers=titular).status_code == 403
        registro_global = respuesta(c.get(global_audit, headers=plataforma, params={"consorcio_id": consorcio["id"]}), 200)
        assert registro_global["siguiente"] == registro["siguiente"]
        assert all("actor_nombre_actual" not in e for e in registro["items"])
        assert all("actor_nombre_actual" in e and "actor_rol_global_actual" in e for e in registro_global["items"])
        assert [{k:v for k,v in e.items() if k not in {"actor_nombre_actual", "actor_rol_global_actual", "actor_rol_global_evento"}}
                for e in registro_global["items"]] == registro["items"]
        assert c.get(auditoria, headers=titular).headers["Cache-Control"] == "private, no-store"
        assert c.post(auditoria, headers=titular, json={}).status_code == 405
        monitor = "/admin/plataforma/monitoreo-seguridad"
        assert c.get(monitor, headers=titular).status_code == 403
        assert c.get(monitor, headers=plataforma, params={"horas": 1}).status_code == 422
        respuesta_monitor = c.get(monitor, headers=plataforma, params={"horas": 24})
        assert respuesta_monitor.headers["Cache-Control"] == "private, no-store"
        datos_monitor = respuesta(respuesta_monitor, 200)
        assert len(datos_monitor["serie"]) == 24
        assert datos_monitor["totales"]["accesos_confirmados"] >= 1
        assert datos_monitor["totales"]["api_403"] >= 1
        assert len(respuesta(c.get(monitor, headers=plataforma, params={"horas": 168}), 200)["serie"]) == 168
        perfil = respuesta(c.put("/usuarios/me", headers=titular, json={
            "nombre": "Titular actualizado ficticio", "email": "admin-piloto@example.com",
        }), 200)
        assert perfil["nombre"] == "Titular actualizado ficticio"
        modificaciones = respuesta(c.get(global_audit, headers=plataforma, params={
            "accion": "USUARIO_NOMBRE_MODIFICADO", "actor_id": administrador, "rol_evento": "USUARIO",
        }), 200)["items"]
        assert len(modificaciones) == 1
        assert modificaciones[0]["actor_rol_global_evento"] == "USUARIO"
        assert modificaciones[0]["consorcio_id"] is None
        assert respuesta(c.get(global_audit, headers=plataforma, params={
            "accion": "USUARIO_NOMBRE_MODIFICADO", "rol_evento": "SUPER_ADMIN",
        }), 200)["items"] == []

    with Session(base_postgresql_migrada) as db:
        assert len(list(db.scalars(select(AceptacionContratoPiloto)))) == 1
        assert list(db.scalars(select(CobroSuscripcion))) == []


def _huellas_postgresql(engine):
    """Compare every public table and sequence without dumping row contents to logs."""
    with engine.connect() as conn:
        conn.execute(text("SET LOCAL TIME ZONE 'UTC'"))
        conn.execute(text("SET LOCAL bytea_output TO 'hex'"))
        inspector = inspect(conn)
        quote = conn.dialect.identifier_preparer.quote_identifier
        huellas = {}
        for tabla in inspector.get_table_names(schema="public"):
            nombre = f'public.{quote(tabla)}'
            filas = sorted(conn.execute(
                text(f"SELECT to_jsonb(fila)::text FROM {nombre} AS fila")
            ).scalars())
            huellas[tabla] = (len(filas), sha256("\n".join(filas).encode("utf-8")).hexdigest())
        secuencias = {}
        for secuencia in inspector.get_sequence_names(schema="public"):
            nombre = f'public.{quote(secuencia)}'
            secuencias[secuencia] = tuple(conn.execute(
                text(f"SELECT last_value, is_called FROM {nombre}")
            ).one())
        return huellas, secuencias


def _cliente_pg(comando, contenedor):
    if contenedor:
        # GitHub Actions already runs the matching server/client image.
        assert re.fullmatch(r"[a-f0-9]{64}", contenedor), "ID de contenedor inválido"
        docker = shutil.which("docker")
        assert docker, "Docker no disponible en el entorno de CI"
        env_pg = ("PGHOST", "PGPORT", "PGUSER", "PGPASSWORD", "PGDATABASE", "PGCONNECT_TIMEOUT")
        return [docker, "exec", "-i", *[arg for var in env_pg for arg in ("-e", var)],
                contenedor, comando]
    cliente = shutil.which(comando)
    assert cliente, f"Instalar {comando} compatible con PostgreSQL de pruebas"
    return [cliente]


def _ejecutar_cliente_pg(comando, args, url, contenedor=None, *, stdin=None, stdout=None):
    # Avoid credentials in the command line and inherited connection overrides.
    env = {k: v for k, v in os.environ.items() if not k.startswith("PG")}
    for variable, valor in {
        "PGHOST": "127.0.0.1" if contenedor else url.host,
        "PGPORT": 5432 if contenedor else (url.port or 5432),
        "PGUSER": url.username, "PGPASSWORD": url.password, "PGDATABASE": url.database,
    }.items():
        if valor is not None:
            env[variable] = str(valor)
    env["PGCONNECT_TIMEOUT"] = "5"
    try:
        subprocess.run([*_cliente_pg(comando, contenedor), "--no-password", *args],
                       env=env, check=True, stdin=stdin if stdin is not None else subprocess.DEVNULL,
                       stdout=stdout if stdout is not None else subprocess.PIPE,
                       stderr=subprocess.PIPE, timeout=120)
    except (subprocess.CalledProcessError, subprocess.TimeoutExpired):
        pytest.fail(f"{comando} no pudo completar el ensayo aislado")


def test_respaldo_y_restauracion_postgresql(base_postgresql_migrada):
    """A real logical backup, restored into a newly created disposable database."""
    contenedor = os.getenv("TEST_PG_CONTAINER")
    if os.getenv("GITHUB_ACTIONS") == "true":
        assert contenedor, "Se requiere el contenedor PostgreSQL de CI"

    origen = base_postgresql_migrada
    url = origen.url
    assert url.database.startswith("miniloop_piloto_")
    assert url.host in {"localhost", "127.0.0.1", "::1"} and not url.query, (
        "El ensayo de copia requiere una conexión explícita a PostgreSQL local"
    )
    assert url.username and url.password, "Usar credenciales del servidor de pruebas"

    # Insert independent, completely synthetic data; this test also works alone.
    # Use SQL for seed rows; the migrations, not ORM create_all, define the schema.
    with origen.begin() as conn:
        usuario = conn.execute(text(
            "INSERT INTO usuarios (nombre, email, password_hash, estado) "
            "VALUES ('Respaldo ficticio', :email, 'NO_ES_CREDENCIAL', 'ACTIVO') RETURNING id"
        ), {"email": f"respaldo-{uuid4().hex}@example.com"}).scalar_one()
        consorcio = conn.execute(text(
            "INSERT INTO consorcios (nombre, direccion, estado) "
            "VALUES ('Consorcio respaldo', 'Domicilio ficticio', 'ACTIVO') RETURNING id"
        )).scalar_one()
        unidad = conn.execute(text(
            "INSERT INTO unidades (consorcio_id, identificador, metros_cuadrados) "
            "VALUES (:cid, 'RESP-01', 42.50) RETURNING id"
        ), {"cid": consorcio}).scalar_one()
        conn.execute(text(
            "INSERT INTO usuarios_consorcios (usuario_id, consorcio_id, unidad_id, rol) "
            "VALUES (:uid, :cid, :unidad, 'ADMINISTRADOR')"
        ), {"uid": usuario, "cid": consorcio, "unidad": unidad})
        liquidacion = conn.execute(text(
            "INSERT INTO liquidaciones (consorcio_id, mes, anio, total_gastos, fecha_generacion, estado) "
            "VALUES (:cid, 1, 2026, 12345.67, DATE '2026-01-01', 'GENERADA') RETURNING id"
        ), {"cid": consorcio}).scalar_one()
        conn.execute(text(
            "INSERT INTO expensas (liquidacion_id, unidad_id, mes, anio, monto, monto_pagado, estado) "
            "VALUES (:lid, :unidad, 1, 2026, 12345.67, 0, 'PENDIENTE')"
        ), {"lid": liquidacion, "unidad": unidad})
        conn.execute(text(
            "INSERT INTO ingresos (consorcio_id, concepto, monto, fecha, tipo) "
            "VALUES (:cid, 'Ingreso ficticio', 892.13, DATE '2026-01-02', 'MANUAL')"
        ), {"cid": consorcio})
        conn.execute(text(
            "INSERT INTO documentos_consorcio (consorcio_id, autor_id, titulo, categoria, archivo) "
            "VALUES (:cid, :uid, 'Archivo de prueba', 'OTRO', :archivo)"
        ), {"cid": consorcio, "uid": usuario, "archivo": b"contenido ficticio\x00\xff"})
        contenido = "Documento exclusivamente ficticio para restauración."
        conn.execute(text(
            "INSERT INTO aceptacion_contrato_piloto "
            "(referencia, consorcio_id, usuario_id, version, titulo, texto, sha256) "
            "VALUES (:ref, :cid, :uid, 'prueba-backup', 'Aceptación ficticia', :texto, :huella)"
        ), {"ref": str(uuid4()), "cid": consorcio, "uid": usuario, "texto": contenido,
            "huella": sha256(contenido.encode("utf-8")).hexdigest()})

    with origen.begin() as conn:
        conn.execute(text("INSERT INTO auditoria_admin (actor_id, accion, objeto_tipo, objeto_id, consorcio_id) "
                          "VALUES (:uid, 'CONSORCIO_CREADO', 'CONSORCIO', :cid, :cid)"),
                     {"uid": usuario, "cid": consorcio})
    esperado, secuencias = _huellas_postgresql(origen)
    for tabla in ("usuarios", "consorcios", "unidades", "usuarios_consorcios", "liquidaciones",
                  "expensas", "ingresos", "documentos_consorcio", "aceptacion_contrato_piloto", "auditoria_admin"):
        assert esperado[tabla][0] > 0
    assert secuencias

    nombre = "miniloop_restore_" + uuid4().hex
    administracion = create_engine(url.set(database="miniloop_test"), isolation_level="AUTOCOMMIT")
    creada = False
    restaurada = None
    try:
        with TemporaryDirectory(prefix="miniloop-backup-") as temporal:
            archivo = Path(temporal) / "piloto.dump"
            # Stream the binary archive; no filesystem path is shared with Docker.
            with archivo.open("wb") as salida:
                _ejecutar_cliente_pg("pg_dump", [
                    "--format=custom", "--no-owner", "--no-privileges",
                ], url, contenedor, stdout=salida)
            assert archivo.is_file() and archivo.stat().st_size > 0

            # Never restore over the source or the existing integration database.
            with administracion.connect() as conn:
                conn.execute(text(f'CREATE DATABASE "{nombre}" TEMPLATE template0'))
                creada = True
            destino = url.set(database=nombre)
            assert destino.database != url.database
            with archivo.open("rb") as entrada:
                _ejecutar_cliente_pg("pg_restore", [
                    "--no-owner", "--no-privileges", "--exit-on-error", "--single-transaction",
                    "--dbname", nombre,
                ], destino, contenedor, stdin=entrada)

            restaurada = create_engine(destino)
            with Session(restaurada) as db:
                assert base_lista(db), "La restauración debe conservar las revisiones Alembic"
            actual, secuencias_actuales = _huellas_postgresql(restaurada)
            assert set(actual) == set(esperado)
            for tabla, huella in esperado.items():
                assert actual[tabla] == huella, f"Diferencia en tabla {tabla}"
            assert secuencias_actuales == secuencias
            from sqlalchemy.exc import DBAPIError
            with Session(restaurada) as db:
                for sql in ("UPDATE auditoria_admin SET accion='ZONA_CREAR'",
                            "DELETE FROM auditoria_admin", "TRUNCATE auditoria_admin"):
                    with pytest.raises(DBAPIError) as exc:
                        db.execute(text(sql))
                    assert exc.value.orig.sqlstate == "55000"
                    db.rollback()
            assert _huellas_postgresql(restaurada) == (esperado, secuencias)
            assert _huellas_postgresql(origen) == (esperado, secuencias)
    finally:
        if restaurada is not None:
            restaurada.dispose()
        try:
            if creada:
                with administracion.connect() as conn:
                    conn.execute(text(f'DROP DATABASE "{nombre}"'))
        finally:
            administracion.dispose()



def test_sentinel_millon_eventos_y_proteccion_postgresql(base_postgresql_migrada):
    """Synthetic audit-only scale check, never a production dataset."""
    from sqlalchemy.exc import DBAPIError
    from services.auditoria_admin_service import consultar_auditoria
    with Session(base_postgresql_migrada) as db:
        db.execute(text("""INSERT INTO auditoria_admin (actor_id, accion, objeto_tipo, objeto_id, consorcio_id)
          SELECT 1 + g % 1000, 'CONSORCIO_CREADO', 'CONSORCIO', g, g
          FROM generate_series(1, 1000000) AS g"""))
        db.commit()
        db.execute(text("ANALYZE auditoria_admin"))
        db.execute(text("SET LOCAL statement_timeout = '10s'"))
        pagina=consultar_auditoria(db,25,None,None,identidad_actual=True)
        assert len(pagina["items"])==25 and pagina["siguiente"] is not None
        segunda=consultar_auditoria(db,25,pagina["siguiente"],None,identidad_actual=True)
        assert segunda["items"][0]["id"] < pagina["items"][-1]["id"]
        objetivo=consultar_auditoria(db,25,None,None,identidad_actual=True,objeto_tipo="CONSORCIO",objeto_id=999999)
        assert len(objetivo["items"])==1 and objetivo["items"][0]["objeto_id"]==999999
        plan=" ".join(row[0] for row in db.execute(text("EXPLAIN SELECT id FROM auditoria_admin WHERE objeto_tipo='CONSORCIO' AND objeto_id=999999 ORDER BY id DESC LIMIT 25")))
        assert "ix_auditoria_admin_objeto_id" in plan
        db.commit()
        for sql in ("UPDATE auditoria_admin SET accion='ZONA_CREAR' WHERE id=1",
                    "DELETE FROM auditoria_admin WHERE id=1", "TRUNCATE auditoria_admin"):
            with pytest.raises(DBAPIError) as exc:
                db.execute(text(sql))
            assert exc.value.orig.sqlstate=="55000"
            db.rollback()
        assert db.execute(text("SELECT count(*) FROM auditoria_admin")).scalar_one()==1000000


def test_guardian_directorio_100k_consorcios_concurrente(base_postgresql_migrada):
    """100k fictitious tenants, bounded result sets, independent concurrent sessions."""
    from concurrent.futures import ThreadPoolExecutor
    from time import perf_counter
    from services.directorio_plataforma_service import consultar_directorio
    engine = base_postgresql_migrada
    with engine.begin() as conn:
        conn.execute(text("""INSERT INTO consorcios (nombre, direccion, estado)
            SELECT 'Guardian ficticio ' || n, 'Ficticia',
                   CASE WHEN n % 10 = 0 THEN 'PENDIENTE_PAGO' ELSE 'ACTIVO' END
            FROM generate_series(1, 100000) AS n"""))
        conn.execute(text("ANALYZE consorcios"))
        ids = conn.execute(text("SELECT id FROM consorcios ORDER BY id DESC LIMIT 8")).scalars().all()
    with Session(engine) as db:
        db.execute(text("SET LOCAL statement_timeout = '15s'"))
        result = consultar_directorio(db, "consorcios", limite=25)
        assert result["total"] == 100000 and len(result["registros"]) == 25
        assert result["registros"][0]["id"] == ids[0]
        assert consultar_directorio(db, "consorcios", estado="PENDIENTE_PAGO")["total"] == 10000

    def consultar(id):
        with Session(engine) as db:
            db.execute(text("SET LOCAL statement_timeout = '10s'"))
            inicio = perf_counter()
            resultado = consultar_directorio(db, "consorcios", registro_id=id)
            assert resultado["total"] == 1
            assert [r["id"] for r in resultado["registros"]] == [id]
            return perf_counter() - inicio

    with ThreadPoolExecutor(max_workers=8) as pool:
        duraciones = list(pool.map(consultar, ids * 4))
    assert len(duraciones) == 32
    print("Guardian, 32 consultas exactas / 8 workers, máximo observado:", max(duraciones))

    # Actual API route, signed session and independent HTTP clients; not a network load test.
    from fastapi import FastAPI
    from fastapi.testclient import TestClient
    from controllers.control_plataforma_controller import router
    from core.security import crear_access_token
    from database import get_db
    from models.usuario import Usuario
    with Session(engine) as db:
        admin = Usuario(nombre="Guardian", email="guardian@example.invalid",
                        password_hash="unused-fixture", estado="ACTIVO", rol_global="SUPER_ADMIN")
        usuario = Usuario(nombre="Guardian usuario", email="usuario@example.invalid",
                          password_hash="unused-fixture", estado="ACTIVO", rol_global="USUARIO")
        db.add_all([admin, usuario])
        db.flush()
        admin_token = crear_access_token(admin.id)
        user_token = crear_access_token(usuario.id)
        db.commit()

    app = FastAPI()
    app.include_router(router)
    def db_ficticia():
        with Session(engine) as db:
            db.execute(text("SET LOCAL statement_timeout = '15s'"))
            yield db
    app.dependency_overrides[get_db] = db_ficticia
    url = "/admin/plataforma/registros/consorcios"

    def consultar_http(id):
        inicio = perf_counter()
        with TestClient(app) as client:
            r = client.get(url, params={"registro_id": id},
                           headers={"Authorization": f"Bearer {admin_token}"})
            assert r.status_code == 200
            assert r.headers["Cache-Control"] == "private, no-store"
            assert r.json()["total"] == 1
            assert [item["id"] for item in r.json()["registros"]] == [id]
        return perf_counter() - inicio

    with TestClient(app) as client:
        assert client.get(url, headers={"Authorization": f"Bearer {user_token}"}).status_code == 403
    with ThreadPoolExecutor(max_workers=8) as pool:
        tiempos = list(pool.map(consultar_http, ids * 4))
    assert len(tiempos) == 32
    print("Guardian API ASGI, 32 solicitudes / 8 workers; máximo observado:", max(tiempos))
