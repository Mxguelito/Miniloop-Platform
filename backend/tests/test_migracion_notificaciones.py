"""Exercise actual PostgreSQL triggers in an isolated, rolled-back schema."""
import importlib.util
import os
from pathlib import Path
from uuid import uuid4

import pytest
from alembic.migration import MigrationContext
from alembic.operations import Operations
from sqlalchemy import create_engine, text


def test_notificaciones_transaccionales_postgresql():
    url = os.getenv("TEST_DATABASE_URL")
    if not url:
        pytest.skip("PostgreSQL de integración no configurado")
    engine = create_engine(url)
    if engine.dialect.name != "postgresql" or engine.url.database != "miniloop_test":
        engine.dispose()
        pytest.fail("Se requiere PostgreSQL miniloop_test")
    schema = "mnotificaciones_" + uuid4().hex
    spec = importlib.util.spec_from_file_location("migration_notificaciones",
        Path(__file__).resolve().parents[1] / "alembic/versions/a71d92e4c308_persist_operational_notifications.py")
    migration = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(migration)
    push_spec = importlib.util.spec_from_file_location("migration_push",
        Path(__file__).resolve().parents[1] / "alembic/versions/b82e03f5d419_push_delivery_queue.py")
    push = importlib.util.module_from_spec(push_spec)
    push_spec.loader.exec_module(push)
    incident_spec = importlib.util.spec_from_file_location("migration_incident",
        Path(__file__).resolve().parents[1] / "alembic/versions/c93f01a6b52d_delivery_incident_audit.py")
    incident = importlib.util.module_from_spec(incident_spec)
    incident_spec.loader.exec_module(incident)
    try:
        with engine.connect() as c:
            tx = c.begin()
            try:
                c.execute(text(f"CREATE SCHEMA {schema}"))
                c.execute(text(f"SET LOCAL search_path TO {schema}"))
                for ddl in (
                    "usuarios (id integer PRIMARY KEY, estado text)",
                    "usuarios_comercios (usuario_id integer, comercio_id integer, rol text)",
                    "repartidores (id integer, usuario_id integer, estado text)",
                    "usuarios_consorcios (usuario_id integer, consorcio_id integer, unidad_id integer, rol text)",
                    "suscripciones (consorcio_id integer, estado text, fecha_inicio timestamptz, fecha_vencimiento timestamptz)",
                    "unidades (id integer, consorcio_id integer)",
                    "pedidos (id integer, usuario_id integer, comercio_id integer, estado text)",
                    "entregas (id integer, pedido_id integer, repartidor_id integer, estado text)",
                    "ventas_presenciales (id integer, comercio_id integer, anulado_en timestamp)",
                    "comunicados (id integer, consorcio_id integer, autor_id integer, importante boolean)",
                    "solicitudes_consorcio (id integer, consorcio_id integer, usuario_id integer, estado text, respuesta text)",
                    "expensas (id integer, unidad_id integer, estado text, monto_pagado integer, fecha_vencimiento date)",
                    "recargos_expensas (id integer, expensa_id integer, anulado_en date, monto_pagado integer)",
                ):
                    c.execute(text("CREATE TABLE " + ddl))
                c.execute(text("INSERT INTO usuarios VALUES (1,'ACTIVO'),(2,'ACTIVO'),(3,'ACTIVO'),(4,'ACTIVO'),(5,'INACTIVO')"))
                c.execute(text("INSERT INTO usuarios_comercios VALUES (2,1,'PROPIETARIO'),(3,1,'EMPLEADO'),(5,1,'PROPIETARIO')"))
                c.execute(text("INSERT INTO usuarios_consorcios VALUES (1,1,1,'MIEMBRO'),(2,1,2,'ADMINISTRADOR'),(3,2,3,'MIEMBRO')"))
                c.execute(text("INSERT INTO suscripciones VALUES (1,'ACTIVA',now()-interval '1 day',now()+interval '1 day')"))
                c.execute(text("INSERT INTO unidades VALUES (1,1),(2,1),(3,2)"))
                c.execute(text("INSERT INTO repartidores VALUES (1,4,'ACTIVO')"))
                with Operations.context(MigrationContext.configure(c)):
                    migration.upgrade()
                    push.upgrade()
                c.execute(text("INSERT INTO push_suscripciones(usuario_id,huella,endpoint,p256dh,auth,vence_en) VALUES (2,'a','test','key','auth',now()+interval '1 day'),(1,'b','test','key','auth',now()-interval '1 day')"))
                def recipients():
                    return c.execute(text("SELECT usuario_id FROM notificaciones ORDER BY id")).scalars().all()
                c.execute(text("INSERT INTO pedidos VALUES (1,1,1,'PENDIENTE')"))
                assert sorted(recipients()) == [1,2]
                assert c.scalar(text("SELECT count(*) FROM push_envios")) == 1
                c.execute(text("UPDATE pedidos SET estado='PENDIENTE'"))
                assert len(recipients()) == 2
                with c.begin_nested() as savepoint:
                    c.execute(text("UPDATE pedidos SET estado='LISTO'"))
                    assert len(recipients()) == 4
                    assert c.scalar(text("SELECT count(*) FROM push_envios")) == 2
                    savepoint.rollback()
                assert c.scalar(text("SELECT count(*) FROM push_envios")) == 1
                assert len(recipients()) == 2
                c.execute(text("UPDATE pedidos SET estado='PREPARANDO'"))
                c.execute(text("UPDATE pedidos SET estado='LISTO'"))
                assert len(recipients()) == 6
                c.execute(text("INSERT INTO entregas VALUES (1,1,1,'ASIGNADA')"))
                assert sorted(recipients()[-3:]) == [1,2,4]
                c.execute(text("INSERT INTO comunicados VALUES (1,1,2,true)"))
                assert recipients()[-1:] == [1]
                c.execute(text("INSERT INTO solicitudes_consorcio VALUES (1,1,1,'PENDIENTE',NULL)"))
                assert recipients()[-1:] == [2]
                c.execute(text("UPDATE solicitudes_consorcio SET respuesta='TEXTO PRIVADO', estado='RESUELTA'"))
                assert recipients()[-1:] == [1]
                c.execute(text("INSERT INTO expensas VALUES (1,1,'PENDIENTE',0,NULL)"))
                assert recipients()[-1:] == [1]
                c.execute(text("INSERT INTO recargos_expensas VALUES (1,1,NULL,0)"))
                assert recipients()[-1:] == [1]
                c.execute(text("INSERT INTO ventas_presenciales VALUES (1,1,NULL)"))
                assert recipients()[-1:] == [2]
                assert c.scalar(text("SELECT count(*) FROM notificaciones WHERE detalle LIKE '%PRIVADO%'")) == 0
                assert len(recipients()) == 15
                c.execute(text("ALTER TABLE usuarios ADD COLUMN rol_global text"))
                c.execute(text("UPDATE usuarios SET rol_global='SUPER_ADMIN' WHERE id IN (2,5)"))
                c.execute(text("CREATE TABLE incidencias_entrega (id integer PRIMARY KEY, entrega_id integer, estado text)"))
                with Operations.context(MigrationContext.configure(c)):
                    incident.upgrade()
                c.execute(text("INSERT INTO incidencias_entrega VALUES (1,1,'ABIERTA',NULL,NULL)"))
                assert recipients()[-1:]==[2]
                assert c.scalar(text("SELECT count(*) FROM notificaciones WHERE alcance='plataforma_admin'"))==1
                with c.begin_nested() as sp:
                    c.execute(text("UPDATE incidencias_entrega SET estado='CERRADA', resuelto_por_id=2, nota_resolucion='PRIVADO'"))
                    assert c.scalar(text("SELECT count(*) FROM notificaciones WHERE alcance='plataforma_admin'"))==2
                    sp.rollback()
                assert c.scalar(text("SELECT count(*) FROM notificaciones WHERE alcance='plataforma_admin'"))==1
                with Operations.context(MigrationContext.configure(c)):
                    incident.downgrade()
                    push.downgrade()
                    migration.downgrade()
                assert c.scalar(text("SELECT count(*) FROM pedidos")) == 1
            finally:
                tx.rollback()
    finally:
        engine.dispose()
