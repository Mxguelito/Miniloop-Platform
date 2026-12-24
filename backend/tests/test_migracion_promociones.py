import importlib.util
import os
from pathlib import Path
from uuid import uuid4

import pytest
from alembic.migration import MigrationContext
from alembic.operations import Operations
from sqlalchemy import create_engine, text


def comprobar_migracion(c):
    spec = importlib.util.spec_from_file_location(
        "migration_promociones",
        Path(__file__).resolve().parents[1] / "alembic/versions/b95f37c24a68_add_community_promotions.py",
    )
    migration = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(migration)
    c.execute(text("CREATE TABLE comercios (id integer PRIMARY KEY)"))
    c.execute(text("INSERT INTO comercios VALUES (1)"))
    with Operations.context(MigrationContext.configure(c)):
        migration.upgrade()
        assert c.execute(text("SELECT COUNT(*) FROM promociones_comunitarias")).scalar() == 0
        c.execute(text("""INSERT INTO promociones_comunitarias
            (comercio_id,titulo,condiciones,desde,hasta,publicada,actualizado_en)
            VALUES (1,'Oferta prueba','Condiciones ficticias','2026-12-24','2026-12-25',true,'2026-12-24 10:00:00')"""))
        with pytest.raises(RuntimeError, match="promociones registradas"):
            migration.downgrade()
        c.execute(text("DELETE FROM promociones_comunitarias"))
        migration.downgrade()
    assert c.execute(text("SELECT COUNT(*) FROM comercios")).scalar() == 1


def test_migracion_promociones_sqlite():
    engine = create_engine("sqlite:///:memory:")
    try:
        with engine.begin() as c:
            comprobar_migracion(c)
    finally:
        engine.dispose()


def test_migracion_promociones_postgresql():
    url = os.getenv("TEST_DATABASE_URL")
    if not url:
        pytest.skip("PostgreSQL de integración no configurado")
    engine = create_engine(url)
    if engine.dialect.name != "postgresql" or engine.url.database != "miniloop_test":
        engine.dispose()
        pytest.fail("Se requiere PostgreSQL miniloop_test")
    schema = "mpromo_" + uuid4().hex
    try:
        with engine.connect() as c:
            tx = c.begin()
            try:
                c.execute(text(f"CREATE SCHEMA {schema}"))
                c.execute(text(f"SET LOCAL search_path TO {schema}"))
                comprobar_migracion(c)
            finally:
                tx.rollback()
    finally:
        engine.dispose()
