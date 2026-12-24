import importlib.util
import os
from pathlib import Path
from uuid import uuid4

import pytest
from alembic.migration import MigrationContext
from alembic.operations import Operations
from sqlalchemy import create_engine, text


def test_migracion_ventas_presenciales_postgresql():
    url=os.getenv("TEST_DATABASE_URL")
    if not url:
        pytest.skip("PostgreSQL de integración no configurado")
    engine=create_engine(url)
    if engine.dialect.name!="postgresql" or engine.url.database!="miniloop_test":
        engine.dispose();pytest.fail("Se requiere PostgreSQL miniloop_test")
    schema="mventas_"+uuid4().hex
    spec=importlib.util.spec_from_file_location("migration_ventas",
        Path(__file__).resolve().parents[1]/"alembic/versions/a84e26b13f57_add_counter_sales.py")
    migration=importlib.util.module_from_spec(spec);spec.loader.exec_module(migration)
    try:
        with engine.connect() as c:
            tx=c.begin()
            try:
                c.execute(text(f"CREATE SCHEMA {schema}"))
                c.execute(text(f"SET LOCAL search_path TO {schema}"))
                for tabla in ("comercios","usuarios","productos"):
                    c.execute(text(f"CREATE TABLE {tabla} (id integer PRIMARY KEY)"))
                c.execute(text("CREATE TABLE pedidos (id integer PRIMARY KEY, usuario_id integer NOT NULL, comercio_id integer NOT NULL)"))
                c.execute(text("INSERT INTO pedidos VALUES (1,1,1)"))
                with Operations.context(MigrationContext.configure(c)):
                    migration.upgrade()
                assert c.execute(text("SELECT operacion_id FROM pedidos WHERE id=1")).scalar() is None
                assert c.execute(text("SELECT COUNT(*) FROM ventas_presenciales")).scalar()==0
                with Operations.context(MigrationContext.configure(c)):
                    migration.downgrade()
                assert c.execute(text("SELECT COUNT(*) FROM pedidos")).scalar()==1
            finally:
                tx.rollback()
    finally:
        engine.dispose()
