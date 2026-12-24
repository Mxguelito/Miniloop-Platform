import importlib.util
import os
from pathlib import Path
from uuid import uuid4

import pytest
from alembic.migration import MigrationContext
from alembic.operations import Operations
from sqlalchemy import create_engine, text


def test_migracion_fidelidad_postgresql():
    url = os.getenv("TEST_DATABASE_URL")
    if not url:
        pytest.skip("PostgreSQL de integración no configurado")
    engine = create_engine(url)
    if engine.dialect.name != "postgresql" or engine.url.database != "miniloop_test":
        engine.dispose()
        pytest.fail("Se requiere PostgreSQL miniloop_test")
    schema = "mfidelidad_" + uuid4().hex
    raiz = Path(__file__).resolve().parents[1] / "alembic/versions"

    def cargar(nombre):
        spec = importlib.util.spec_from_file_location(nombre, raiz / nombre)
        modulo = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(modulo)
        return modulo

    anterior = cargar("b95f37c24a68_add_community_promotions.py")
    actual = cargar("c06a48d35b79_add_loyalty_redemptions.py")
    try:
        with engine.connect() as c:
            tx = c.begin()
            try:
                c.execute(text(f"CREATE SCHEMA {schema}"))
                c.execute(text(f"SET LOCAL search_path TO {schema}"))
                c.execute(text("CREATE TABLE comercios (id integer PRIMARY KEY)"))
                c.execute(text("CREATE TABLE usuarios (id integer PRIMARY KEY)"))
                c.execute(text("INSERT INTO comercios VALUES (1)"))
                c.execute(text("INSERT INTO usuarios VALUES (1)"))
                with Operations.context(MigrationContext.configure(c)):
                    anterior.upgrade()
                    c.execute(text("""INSERT INTO promociones_comunitarias
                        (comercio_id,titulo,condiciones,desde,hasta,publicada,actualizado_en)
                        VALUES (1,'Oferta prueba','Condiciones ficticias','2026-12-24','2026-12-25',true,'2026-12-24 10:00:00')"""))
                    actual.upgrade()
                    assert tuple(c.execute(text("SELECT minimo_pedidos, version FROM promociones_comunitarias")).one()) == (0,1)
                    assert c.execute(text("SELECT COUNT(*) FROM canjes_comunitarios")).scalar() == 0
                    c.execute(text("UPDATE promociones_comunitarias SET minimo_pedidos=2"))
                    c.execute(text("""INSERT INTO canjes_comunitarios
                        (comercio_id,version,usuario_id,codigo,creado_en) VALUES
                        (1,1,1,'codigo_ficticio','2026-12-24 10:00:00')"""))
                    with pytest.raises(RuntimeError):
                        actual.downgrade()
                    c.execute(text("DELETE FROM canjes_comunitarios"))
                    c.execute(text("UPDATE promociones_comunitarias SET minimo_pedidos=0"))
                    actual.downgrade()
                    assert c.execute(text("SELECT titulo FROM promociones_comunitarias")).scalar() == "Oferta prueba"
            finally:
                tx.rollback()
    finally:
        engine.dispose()
