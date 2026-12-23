"""Verify the new migration against PostgreSQL, in an isolated rolled-back schema."""
import importlib.util
import os
from pathlib import Path
from uuid import uuid4

import pytest
from alembic.migration import MigrationContext
from alembic.operations import Operations
from sqlalchemy import create_engine, text


def test_migracion_cobranzas_postgresql():
    url = os.getenv("TEST_DATABASE_URL")
    if not url:
        pytest.skip("PostgreSQL de integración no configurado")
    engine = create_engine(url)
    if engine.dialect.name != "postgresql" or engine.url.database != "miniloop_test":
        engine.dispose()
        pytest.fail("Se requiere PostgreSQL miniloop_test")
    schema = "cobranzas_" + uuid4().hex
    spec = importlib.util.spec_from_file_location("migration_cobranzas",
        Path(__file__).resolve().parents[1] / "alembic/versions/e62b89d01f34_add_collection_ledger.py")
    migration = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(migration)
    try:
        with engine.connect() as conn:
            tx = conn.begin()
            try:
                conn.execute(text(f"CREATE SCHEMA {schema}"))
                conn.execute(text(f"SET LOCAL search_path TO {schema}"))
                conn.execute(text("CREATE TABLE usuarios (id integer PRIMARY KEY)"))
                conn.execute(text("CREATE TABLE expensas (id integer PRIMARY KEY, monto numeric(12,2) NOT NULL, estado varchar(20) NOT NULL)"))
                conn.execute(text("CREATE TABLE ingresos (id integer PRIMARY KEY)"))
                conn.execute(text("INSERT INTO expensas VALUES (1, 100, 'PAGADA'), (2, 200, 'PENDIENTE')"))
                with Operations.context(MigrationContext.configure(conn)):
                    migration.upgrade()
                assert conn.execute(text("SELECT monto_pagado FROM expensas ORDER BY id")).scalars().all() == [100,0]
                assert conn.execute(text("SELECT fecha_vencimiento FROM expensas ORDER BY id")).scalars().all() == [None,None]
                conn.execute(text("INSERT INTO usuarios VALUES (1)"))
                conn.execute(text("INSERT INTO recargos_expensas (expensa_id,tipo,periodo,base,porcentaje,monto,motivo,fecha,creado_por) VALUES (2,'INTERES','2026-12',200,5,10,'Prueba',CURRENT_DATE,1)"))
                assert conn.execute(text("SELECT monto_pagado FROM recargos_expensas")).scalar() == 0
            finally:
                tx.rollback()
    finally:
        engine.dispose()
