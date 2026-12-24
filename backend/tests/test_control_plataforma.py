from datetime import UTC, datetime, timedelta
from decimal import Decimal

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, select
from sqlalchemy.orm import Session
from sqlalchemy.pool import StaticPool

from main import app as _app  # register application models
from database import Base, get_db
from dependencies.auth_dependency import get_current_user
from controllers.control_plataforma_controller import router
from models.cobro_suscripcion import CobroSuscripcion
from models.comercio import Comercio
from models.consorcio import Consorcio
from models.entrega import Entrega
from models.incidencia_entrega import IncidenciaEntrega
from models.pedido import Pedido
from models.plan import Plan
from models.repartidor import Repartidor
from models.suscripcion import Suscripcion
from models.usuario import Usuario
from models.zona import Zona
from models.zona_comercial_consorcio import ZonaComercialConsorcio
from services.control_plataforma_service import obtener_control_plataforma
from scripts.habilitar_primer_admin import habilitar_primer_admin


def test_control_plataforma_periodos_cobertura_y_permisos():
    engine=create_engine("sqlite://",poolclass=StaticPool,connect_args={"check_same_thread":False})
    ahora=datetime(2026,12,24,12,tzinfo=UTC)
    try:
        Base.metadata.create_all(engine,tables=[m.__table__ for m in (
            Usuario,Zona,Comercio,Consorcio,ZonaComercialConsorcio,Pedido,Repartidor,
            Entrega,IncidenciaEntrega,Plan,Suscripcion,CobroSuscripcion)])
        with Session(engine) as db:
            admin=Usuario(id=1,nombre="Admin",email="admin@example.test",password_hash="ficticio",rol_global="SUPER_ADMIN")
            normal=Usuario(id=2,nombre="Vecino",email="vecino@example.test",password_hash="ficticio")
            inactivo=Usuario(id=3,nombre="Inactivo",email="inactivo@example.test",password_hash="ficticio",estado="INACTIVO")
            db.add_all([admin,normal,inactivo,Zona(id=1,nombre="Barrio"),Zona(id=2,nombre="Otra",estado="INACTIVA")])
            db.add_all([Comercio(id=1,nombre="Local",categoria="Kiosco",direccion="Ficticia",zona_id=1),
                        Comercio(id=2,nombre="Local 2",categoria="Kiosco",direccion="Ficticia",zona_id=2),
                        Comercio(id=3,nombre="Local 3",categoria="Kiosco",direccion="Ficticia"),
                        Comercio(id=4,nombre="Local 4",categoria="Kiosco",direccion="Ficticia",estado="INACTIVO",zona_id=1)])
            db.add_all([Consorcio(id=i,nombre=f"Consorcio {i}",direccion="Ficticia") for i in range(1,4)])
            db.add(ZonaComercialConsorcio(consorcio_id=1,zona_id=1))
            db.add_all([Repartidor(id=1,usuario_id=2,zona_id=1,transporte="BICICLETA"),
                        Repartidor(id=2,usuario_id=3,zona_id=1,transporte="BICICLETA"),
                        Plan(id=1,codigo="PRUEBA",nombre="Prueba",precio_mensual=100,limite_unidades=10)])
            db.add_all([Suscripcion(id=1,consorcio_id=1,plan_id=1,precio_contratado=100,estado="ACTIVA",
                                    fecha_inicio=ahora-timedelta(days=20),fecha_vencimiento=ahora+timedelta(days=3)),
                        Suscripcion(id=2,consorcio_id=2,plan_id=1,precio_contratado=100,estado="ACTIVA",
                                    fecha_inicio=ahora-timedelta(days=40),fecha_vencimiento=ahora-timedelta(days=1)),
                        Suscripcion(id=3,consorcio_id=3,plan_id=1,precio_contratado=100,estado="ACTIVA",
                                    fecha_inicio=ahora+timedelta(days=1),fecha_vencimiento=ahora+timedelta(days=31))])
            # Argentina local month starts 03:00 UTC. Separate currencies and exclude previous month.
            for i,moneda,monto,fecha in [(1,"ARS",100,datetime(2026,12,1,3,tzinfo=UTC)),
                                        (2,"USD",10,ahora),(3,"ARS",99,datetime(2026,12,1,2,59,tzinfo=UTC)),
                                        (4,"ARS",50,ahora+timedelta(days=1))]:
                db.add(CobroSuscripcion(suscripcion_id=1,mercado_pago_cobro_id=f"c{i}",mercado_pago_pago_id=f"p{i}",
                                        moneda=moneda,monto=monto,fecha_aprobacion=fecha))
            for i,estado,fecha in [(1,"PENDIENTE",ahora),(2,"ENTREGADO",ahora-timedelta(days=1)),
                                  (3,"CANCELADO",ahora-timedelta(days=2)),
                                  (4,"ENTREGADO",datetime(2026,12,1,2,59,tzinfo=UTC))]:
                db.add(Pedido(id=i,usuario_id=2,comercio_id=1,estado=estado,total=100,fecha_creacion=fecha))
            db.add(Entrega(id=1,pedido_id=1,zona_id=1,destino="Domicilio ficticio",estado="PENDIENTE"))
            db.add(IncidenciaEntrega(entrega_id=1,usuario_id=2,tipo="PRUEBA",estado="ABIERTA"))
            db.commit()
            r=obtener_control_plataforma(db,ahora)
            assert r["periodo"]=="2026-12"
            assert (r["usuarios_activos"],r["comercios_activos"],r["consorcios_activos"])==(2,3,3)
            assert (r["suscripciones_vigentes"],r["suscripciones_vencen_7_dias"])==(1,1)
            assert (r["pedidos_hoy"],r["pedidos_mes"],r["pedidos_mes_entregados"],r["pedidos_mes_cancelados"])==(1,3,1,1)
            assert (r["pedidos_abiertos"],r["entregas_sin_repartidor"],r["incidencias_abiertas"],r["comercios_sin_zona_activa"])==(1,1,1,2)
            assert r["cobertura"]==[{"zona_id":1,"nombre":"Barrio","comercios":1,"consorcios":1,"repartidores":1}]
            assert [(c["moneda"],c["cantidad"],Decimal(c["importe"])) for c in r["cobros_suscripcion_mes"]]==[("ARS",1,Decimal("100")),("USD",1,Decimal("10"))]
            actual=normal
            app=FastAPI();app.include_router(router)
            app.dependency_overrides[get_db]=lambda:db
            app.dependency_overrides[get_current_user]=lambda:actual
            with TestClient(app) as c:
                assert c.get("/admin/plataforma/resumen").status_code==403
                actual=admin
                resp=c.get("/admin/plataforma/resumen")
                assert resp.status_code==200 and resp.headers["Cache-Control"]=="private, no-store"
                assert "Domicilio ficticio" not in resp.text and "vecino@example.test" not in resp.text
    finally:engine.dispose()


def test_primer_admin_solo_cuenta_activa_confirmacion_y_no_segundo_admin():
    engine=create_engine("sqlite://")
    try:
        Usuario.__table__.create(engine)
        t=Usuario.__table__
        with engine.begin() as conn:
            conn.execute(t.insert(),[dict(nombre="A",email="a@example.test",password_hash="ficticio",estado="ACTIVO"),
                                    dict(nombre="B",email="b@example.test",password_hash="ficticio",estado="ACTIVO"),
                                    dict(nombre="C",email="c@example.test",password_hash="ficticio",estado="INACTIVO")])
            with pytest.raises(ValueError):habilitar_primer_admin(conn,"no@example.test",True)
            with pytest.raises(ValueError):habilitar_primer_admin(conn,"c@example.test",True)
            assert "Simulación" in habilitar_primer_admin(conn,"a@example.test")
            assert conn.scalar(select(t.c.rol_global).where(t.c.email=="a@example.test"))=="USUARIO"
            assert "habilitado" in habilitar_primer_admin(conn,"a@example.test",True)
            assert conn.scalar(select(t.c.rol_global).where(t.c.email=="a@example.test"))=="SUPER_ADMIN"
            with pytest.raises(ValueError):habilitar_primer_admin(conn,"b@example.test",True)
            assert conn.scalar(select(t.c.rol_global).where(t.c.email=="b@example.test"))=="USUARIO"
    finally:engine.dispose()


def test_primer_admin_concurrente_postgresql():
    import os
    from concurrent.futures import ThreadPoolExecutor
    from threading import Barrier
    from uuid import uuid4
    from sqlalchemy import text
    from sqlalchemy.engine import make_url

    url = os.getenv("TEST_DATABASE_URL")
    if not url:
        pytest.skip("PostgreSQL de integración no configurado")
    parsed = make_url(url)
    if parsed.get_backend_name() != "postgresql" or parsed.database != "miniloop_test":
        pytest.fail("Se requiere PostgreSQL miniloop_test")
    schema = "owner_" + uuid4().hex
    admin_engine = create_engine(url)
    isolated = None
    try:
        with admin_engine.begin() as conn:
            conn.execute(text(f'CREATE SCHEMA "{schema}"'))
        isolated = create_engine(url, connect_args={"options": f"-csearch_path={schema}"})
        tabla = Usuario.__table__
        tabla.create(isolated)
        emails = ["a@example.test", "b@example.test"]
        with isolated.begin() as conn:
            conn.execute(tabla.insert(), [dict(nombre="Prueba", email=e, password_hash="ficticio", estado="ACTIVO") for e in emails])
        barrier = Barrier(2)

        def promover(email):
            try:
                with isolated.begin() as conn:
                    barrier.wait(timeout=10)
                    habilitar_primer_admin(conn, email, True)
                return True
            except ValueError:
                return False

        with ThreadPoolExecutor(max_workers=2) as pool:
            assert sorted(pool.map(promover, emails)) == [False, True]
        with isolated.connect() as conn:
            assert sorted(conn.execute(select(tabla.c.rol_global)).scalars()) == ["SUPER_ADMIN", "USUARIO"]
    finally:
        if isolated is not None:
            isolated.dispose()
        try:
            with admin_engine.begin() as conn:
                conn.execute(text(f'DROP SCHEMA IF EXISTS "{schema}" CASCADE'))
        finally:
            admin_engine.dispose()
