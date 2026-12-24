import importlib.util
import os
from pathlib import Path
from uuid import uuid4

import pytest
from alembic.migration import MigrationContext
from alembic.operations import Operations
from sqlalchemy import create_engine, text


def comprobar(c):
    path=Path(__file__).resolve().parents[1]/"alembic/versions/e28c70f3a591_add_product_favorites.py"
    spec=importlib.util.spec_from_file_location("migracion_favoritos",path)
    migration=importlib.util.module_from_spec(spec);spec.loader.exec_module(migration)
    c.execute(text("CREATE TABLE usuarios (id integer PRIMARY KEY)"))
    c.execute(text("CREATE TABLE productos (id integer PRIMARY KEY, stock integer)"))
    c.execute(text("INSERT INTO usuarios VALUES (1)"))
    c.execute(text("INSERT INTO productos VALUES (1, 4)"))
    with Operations.context(MigrationContext.configure(c)):
        migration.upgrade()
        assert c.execute(text("SELECT COUNT(*) FROM productos_favoritos")).scalar()==0
        c.execute(text("INSERT INTO productos_favoritos VALUES (1, 1)"))
        with pytest.raises(RuntimeError):
            migration.downgrade()
        c.execute(text("DELETE FROM productos_favoritos"))
        migration.downgrade()
    assert c.execute(text("SELECT stock FROM productos")).scalar()==4


def test_migracion_favoritos_sqlite():
    engine=create_engine("sqlite:///:memory:")
    try:
        with engine.begin() as c:comprobar(c)
    finally:engine.dispose()


def test_migracion_favoritos_postgresql():
    url=os.getenv("TEST_DATABASE_URL")
    if not url:pytest.skip("PostgreSQL de integración no configurado")
    engine=create_engine(url)
    if engine.dialect.name!="postgresql" or engine.url.database!="miniloop_test":
        engine.dispose();pytest.fail("Se requiere PostgreSQL miniloop_test")
    schema="mfavor_"+uuid4().hex
    try:
        with engine.connect() as c:
            tx=c.begin()
            try:
                c.execute(text(f"CREATE SCHEMA {schema}"))
                c.execute(text(f"SET LOCAL search_path TO {schema}"))
                comprobar(c)
            finally:tx.rollback()
    finally:engine.dispose()
