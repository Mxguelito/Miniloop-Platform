import importlib.util
import os
from pathlib import Path
from uuid import uuid4

import pytest
from alembic.migration import MigrationContext
from alembic.operations import Operations
from sqlalchemy import create_engine, text


def comprobar(c):
    path=Path(__file__).resolve().parents[1]/"alembic/versions/d17b59e46c80_enrich_product_catalog.py"
    spec=importlib.util.spec_from_file_location("migracion_fichas",path)
    migration=importlib.util.module_from_spec(spec);spec.loader.exec_module(migration)
    c.execute(text("CREATE TABLE productos (id integer PRIMARY KEY, precio NUMERIC(10,2), stock integer)"))
    c.execute(text("INSERT INTO productos VALUES (1, 125.50, 4)"))
    with Operations.context(MigrationContext.configure(c)):
        migration.upgrade()
        assert tuple(c.execute(text("SELECT stock, categoria_producto, foto_version FROM productos")).one())==(4,None,None)
        assert c.execute(text("SELECT COUNT(*) FROM fotos_producto")).scalar()==0
        c.execute(text("UPDATE productos SET presentacion='250 g'"))
        with pytest.raises(RuntimeError):
            migration.downgrade()
        c.execute(text("UPDATE productos SET presentacion=NULL"))
        migration.downgrade()
    assert c.execute(text("SELECT stock FROM productos")).scalar()==4


def test_migracion_fichas_sqlite():
    engine=create_engine("sqlite:///:memory:")
    try:
        with engine.begin() as c:comprobar(c)
    finally:engine.dispose()


def test_migracion_fichas_postgresql():
    url=os.getenv("TEST_DATABASE_URL")
    if not url:pytest.skip("PostgreSQL de integración no configurado")
    engine=create_engine(url)
    if engine.dialect.name!="postgresql" or engine.url.database!="miniloop_test":
        engine.dispose();pytest.fail("Se requiere PostgreSQL miniloop_test")
    schema="mficha_"+uuid4().hex
    try:
        with engine.connect() as c:
            tx=c.begin()
            try:
                c.execute(text(f"CREATE SCHEMA {schema}"))
                c.execute(text(f"SET LOCAL search_path TO {schema}"))
                comprobar(c)
            finally:tx.rollback()
    finally:engine.dispose()
