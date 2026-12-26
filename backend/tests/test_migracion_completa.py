"""Validate a fresh PostgreSQL deployment without touching the test schema."""
import os
from pathlib import Path
import subprocess
import sys
from uuid import uuid4

import pytest
from sqlalchemy import create_engine, inspect, text
from sqlalchemy.engine import make_url
from sqlalchemy.orm import Session

from services.readiness_service import base_lista


def test_migracion_desde_base_vacia_postgresql():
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
        with Session(destino) as db:
            assert base_lista(db)
            columnas = {c["name"] for c in inspect(db.connection()).get_columns("comercios")}
            assert {"foto_perfil", "foto_perfil_version"} <= columnas
            usuarios = {c["name"] for c in inspect(db.connection()).get_columns("usuarios")}
            assert {"mfa_last_step", "mfa_attempt_window", "mfa_attempt_count"} <= usuarios
            tablas = set(inspect(db.connection()).get_table_names())
            assert {"usuarios", "consorcios", "expensas", "comercios", "productos",
                    "pedidos", "valoraciones_comercios", "auditoria_admin", "solicitud_legal", "aceptacion_contrato_piloto"} <= tablas
    finally:
        if destino is not None:
            destino.dispose()
        try:
            if creada:
                with administracion.connect() as conn:
                    conn.execute(text(f'DROP DATABASE "{nombre}"'))
        finally:
            administracion.dispose()
