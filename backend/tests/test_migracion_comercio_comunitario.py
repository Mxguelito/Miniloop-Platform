import importlib.util
import os
from pathlib import Path
from uuid import uuid4

import pytest
from alembic.migration import MigrationContext
from alembic.operations import Operations
from sqlalchemy import create_engine, text
from sqlalchemy.exc import IntegrityError


def test_migracion_zona_comercial_postgresql():
    url = os.getenv("TEST_DATABASE_URL")
    if not url:
        pytest.skip("PostgreSQL de integración no configurado")
    engine = create_engine(url)
    if engine.dialect.name != "postgresql" or engine.url.database != "miniloop_test":
        engine.dispose()
        pytest.fail("Se requiere PostgreSQL miniloop_test")
    schema = "comunidad_" + uuid4().hex
    spec = importlib.util.spec_from_file_location("migration_comunidad",
        Path(__file__).resolve().parents[1] / "alembic/versions/f73c19a02e45_add_community_commerce_zone.py")
    migration = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(migration)
    try:
        with engine.connect() as conn:
            tx = conn.begin()
            try:
                conn.execute(text(f"CREATE SCHEMA {schema}"))
                conn.execute(text(f"SET LOCAL search_path TO {schema}"))
                conn.execute(text("CREATE TABLE consorcios (id integer PRIMARY KEY)"))
                conn.execute(text("CREATE TABLE zonas (id integer PRIMARY KEY)"))
                conn.execute(text("INSERT INTO consorcios VALUES (1),(2)"))
                conn.execute(text("INSERT INTO zonas VALUES (1),(2)"))
                with Operations.context(MigrationContext.configure(conn)):
                    migration.upgrade()
                assert conn.execute(text("SELECT COUNT(*) FROM zonas_comerciales_consorcios")).scalar() == 0
                conn.execute(text("INSERT INTO zonas_comerciales_consorcios VALUES (1,1)"))
                for invalid in ("(1,2)", "(2,999)", "(99,1)"):
                    with pytest.raises(IntegrityError), conn.begin_nested():
                        conn.execute(text(f"INSERT INTO zonas_comerciales_consorcios VALUES {invalid}"))
                assert conn.execute(text("SELECT COUNT(*) FROM consorcios")).scalar() == 2
                with Operations.context(MigrationContext.configure(conn)):
                    migration.downgrade()
                assert conn.execute(text("SELECT COUNT(*) FROM zonas")).scalar() == 2
            finally:
                tx.rollback()
    finally:
        engine.dispose()
