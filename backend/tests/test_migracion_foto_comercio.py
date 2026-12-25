import importlib.util
from pathlib import Path

import pytest
from alembic.migration import MigrationContext
from alembic.operations import Operations
from sqlalchemy import create_engine, text


def test_migracion_foto_comercio_preserva_datos():
    path=Path(__file__).resolve().parents[1]/"alembic/versions/a271a836bd94_add_commerce_profile_photo.py"
    spec=importlib.util.spec_from_file_location("migracion_foto_comercio",path)
    migration=importlib.util.module_from_spec(spec);spec.loader.exec_module(migration)
    engine=create_engine("sqlite:///:memory:")
    try:
        with engine.begin() as c:
            c.execute(text("CREATE TABLE comercios (id integer PRIMARY KEY, nombre varchar(120))"))
            c.execute(text("INSERT INTO comercios VALUES (1, 'Local de prueba')"))
            with Operations.context(MigrationContext.configure(c)):
                migration.upgrade()
                assert tuple(c.execute(text("SELECT nombre, foto_perfil_version, foto_perfil FROM comercios")).one())==("Local de prueba",None,None)
                c.execute(text("UPDATE comercios SET foto_perfil_version='ficticia'"))
                with pytest.raises(RuntimeError):
                    migration.downgrade()
                c.execute(text("UPDATE comercios SET foto_perfil_version=NULL"))
                migration.downgrade()
            assert c.execute(text("SELECT nombre FROM comercios")).scalar()=="Local de prueba"
    finally:
        engine.dispose()
