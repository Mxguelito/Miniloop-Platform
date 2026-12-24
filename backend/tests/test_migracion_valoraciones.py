import importlib.util
import os
from pathlib import Path
from uuid import uuid4

import pytest
from alembic.migration import MigrationContext
from alembic.operations import Operations
from sqlalchemy import create_engine, text


def comprobar(c):
    path=Path(__file__).resolve().parents[1]/"alembic/versions/f39d81a2b602_add_verified_shop_ratings.py"
    spec=importlib.util.spec_from_file_location("migracion_valoraciones",path)
    migration=importlib.util.module_from_spec(spec);spec.loader.exec_module(migration)
    c.execute(text("CREATE TABLE pedidos (id integer PRIMARY KEY, estado varchar(20))"))
    c.execute(text("INSERT INTO pedidos VALUES (1, 'ENTREGADO')"))
    with Operations.context(MigrationContext.configure(c)):
        migration.upgrade()
        assert c.execute(text("SELECT COUNT(*) FROM valoraciones_comercios")).scalar()==0
        c.execute(text("INSERT INTO valoraciones_comercios VALUES (1, 4)"))
        with pytest.raises(RuntimeError):
            migration.downgrade()
        c.execute(text("DELETE FROM valoraciones_comercios"))
        migration.downgrade()
    assert c.execute(text("SELECT estado FROM pedidos")).scalar()=="ENTREGADO"


def test_migracion_valoraciones_sqlite():
    engine=create_engine("sqlite:///:memory:")
    try:
        with engine.begin() as c:comprobar(c)
    finally:engine.dispose()


def test_migracion_valoraciones_postgresql():
    url=os.getenv("TEST_DATABASE_URL")
    if not url:pytest.skip("PostgreSQL de integración no configurado")
    engine=create_engine(url)
    if engine.dialect.name!="postgresql" or engine.url.database!="miniloop_test":
        engine.dispose();pytest.fail("Se requiere PostgreSQL miniloop_test")
    schema="mvalor_"+uuid4().hex
    try:
        with engine.connect() as c:
            tx=c.begin()
            try:
                c.execute(text(f"CREATE SCHEMA {schema}"))
                c.execute(text(f"SET LOCAL search_path TO {schema}"))
                comprobar(c)
            finally:tx.rollback()
    finally:engine.dispose()
