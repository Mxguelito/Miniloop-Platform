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
from models.reclamo_pedido import ReclamoPedido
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
            Entrega,IncidenciaEntrega,ReclamoPedido,Plan,Suscripcion,CobroSuscripcion)])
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
            db.add_all([ZonaComercialConsorcio(consorcio_id=1,zona_id=1), ZonaComercialConsorcio(consorcio_id=2,zona_id=2)])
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
            assert r["consorcios_sin_zona_activa"]==2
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


def test_directorios_periodo_y_privacidad():
    from models.producto import Producto
    from models.unidad import Unidad
    from models.usuario_consorcio import UsuarioConsorcio
    from models.usuario_comercio import UsuarioComercio
    from models.pedido_item import PedidoItem
    from controllers.analytics_controller import router as analytics_router

    engine=create_engine("sqlite://",poolclass=StaticPool,connect_args={"check_same_thread":False})
    try:
        Base.metadata.create_all(engine,tables=[m.__table__ for m in (
            Usuario,Zona,Comercio,Consorcio,ZonaComercialConsorcio,Pedido,Repartidor,
            Entrega,IncidenciaEntrega,ReclamoPedido,Plan,Suscripcion,CobroSuscripcion,Producto,Unidad,UsuarioConsorcio,UsuarioComercio,PedidoItem)])
        with Session(engine) as db:
            admin=Usuario(id=1,nombre="Dueño",email="dueño@example.test",password_hash="NO_PUBLICAR",rol_global="SUPER_ADMIN")
            vecino=Usuario(id=2,nombre="Vecino",email="vecino@example.test",password_hash="NO_PUBLICAR")
            db.add_all([admin,vecino,Zona(id=1,nombre="Centro"),Consorcio(id=1,nombre="Edificio",direccion="PRIVADO"),
                        Comercio(id=1,nombre="Almacén",categoria="Almacén",direccion="PRIVADO",zona_id=1),
                        Comercio(id=2,nombre="Sin zona",categoria="Kiosco",direccion="PRIVADO"),
                        Plan(id=1,codigo="PLAN",nombre="Plan",precio_mensual=100,limite_unidades=10),
                        Repartidor(id=1,usuario_id=2,zona_id=1,transporte="BICICLETA"),
                        Producto(id=1,comercio_id=1,nombre="Pan",precio=50,stock=0),
                        Unidad(id=1,consorcio_id=1,identificador="PRIVADO"),
                        UsuarioConsorcio(usuario_id=2,consorcio_id=1,unidad_id=1,rol="PROPIETARIO"),
                        UsuarioComercio(usuario_id=2,comercio_id=1,rol="PROPIETARIO")])
            ahora=datetime.now(UTC)
            db.add(Suscripcion(id=1,consorcio_id=1,plan_id=1,precio_contratado=100,estado="ACTIVA",
                fecha_inicio=ahora-timedelta(days=20),fecha_vencimiento=ahora+timedelta(days=3),url_checkout="PRIVADO"))
            for id,estado,fecha in [(1,"ENTREGADO",datetime(2026,12,1,3,tzinfo=UTC)),
                                    (2,"CANCELADO",datetime(2026,12,2,12,tzinfo=UTC)),
                                    (3,"ENTREGADO",datetime(2026,12,1,2,59,tzinfo=UTC))]:
                db.add(Pedido(id=id,usuario_id=2,comercio_id=1,estado=estado,total=100,fecha_creacion=fecha))
                db.add(PedidoItem(pedido_id=id,producto_id=1,cantidad=2,precio_unitario=50,subtotal=100))
            db.add(Entrega(id=1,pedido_id=1,zona_id=1,destino="PRIVADO",estado="ENTREGADO",
                fecha_creacion=datetime(2026,12,1,3,tzinfo=UTC)))
            db.add(Entrega(id=2,pedido_id=2,zona_id=1,destino="PRIVADO",estado="SIN_REPARTIDOR",
                fecha_creacion=datetime(2026,11,25,3,tzinfo=UTC)))
            db.add(CobroSuscripcion(suscripcion_id=1,mercado_pago_cobro_id="PRIVADO",mercado_pago_pago_id="PRIVADO",
                moneda="ARS",monto=100,fecha_aprobacion=datetime(2026,12,1,3,tzinfo=UTC)))
            db.commit()
            actual=vecino
            app=FastAPI();app.include_router(router);app.include_router(analytics_router)
            app.dependency_overrides[get_db]=lambda:db
            app.dependency_overrides[get_current_user]=lambda:actual
            with TestClient(app) as c:
                assert c.get("/admin/plataforma/registros/usuarios").status_code==403
                assert c.get("/admin/plataforma/periodo?mes=2026-12").status_code==403
                actual=admin
                base="/admin/plataforma/registros/"
                for area in ["usuarios","consorcios","comercios","repartidores","pedidos","entregas","suscripciones","cobros"]:
                    r=c.get(base+area,params={"mes":"2026-12"})
                    assert r.status_code==200, (area,r.text)
                    assert r.headers["Cache-Control"]=="private, no-store"
                    assert "PRIVADO" not in r.text and "NO_PUBLICAR" not in r.text and "@example" not in r.text
                r=c.get(base+"usuarios?limite=1").json()
                assert r["total"]==2 and len(r["registros"])==1
                assert r["registros"][0]["roles_consorcio"]=="PROPIETARIO"
                assert r["registros"][0]["roles_comercio"]=="PROPIETARIO"
                assert r["registros"][0]["perfil_repartidor"] is True
                for perfil in ("CONSORCIO", "COMERCIO", "DELIVERY"):
                    assert c.get(base+"usuarios",params={"perfil":perfil}).json()["registros"][0]["id"]==2
                assert c.get(base+"usuarios?perfil=SUPER_ADMIN").json()["registros"][0]["id"]==1
                assert c.get(base+"usuarios?perfil=SIN_VINCULOS").json()["total"]==0
                assert c.get(base+"consorcios?perfil=DELIVERY").status_code==422
                assert c.get(base+"usuarios?pagina=2&limite=1").json()["registros"][0]["id"]==1
                assert c.get(base+"usuarios?q=%25").json()["total"]==0
                assert c.get(base+"usuarios?q=Vecino").json()["total"]==1
                assert c.get(base+"comercios?estado=SIN_ZONA_ACTIVA").json()["total"]==1
                edificio=c.get(base+"consorcios").json()["registros"][0]
                assert edificio["unidades"]==1
                assert edificio["zona_id"] is None
                assert c.get(base+"consorcios?sin_zona_activa=true").json()["total"]==1
                assert c.get(base+"usuarios?zona_id=1").status_code==422
                assert c.get(base+"consorcios?zona_id=1&sin_zona_activa=true").status_code==422
                assert edificio["administradores_vinculados"]==0
                assert edificio["suscripcion_id"]==1 and edificio["plan_vigente"]=="Plan"
                assert edificio["vigencia_plan"]=="POR_VENCER"
                assert edificio["fecha_vencimiento_plan"] is not None
                db.add_all([UsuarioConsorcio(usuario_id=1,consorcio_id=1,rol="ADMINISTRADOR"),
                            Consorcio(id=2,nombre="Sin suscripción",direccion="PRIVADO")])
                db.add(ZonaComercialConsorcio(consorcio_id=1,zona_id=1))
                db.commit()
                vinculados=c.get(base+"consorcios?zona_id=1").json()
                assert vinculados["total"]==1 and vinculados["registros"][0]["zona"]=="Centro"
                assert vinculados["registros"][0]["zona_estado"]=="ACTIVA"
                assert c.get(base+"consorcios?sin_zona_activa=true").json()["registros"][0]["id"]==2
                assert c.get(base+"consorcios?zona_id=987").json()["total"]==0
                assert c.get(base+"consorcios?registro_id=1").json()["registros"][0]["administradores_vinculados"]==1
                sin_plan=c.get(base+"consorcios?registro_id=2").json()["registros"][0]
                assert sin_plan["suscripciones_vigentes"]==0 and sin_plan["suscripcion_id"] is None
                assert sin_plan["plan_vigente"] is None and sin_plan["administradores_vinculados"]==0
                assert c.get(base+"suscripciones?estado=POR_VENCER").json()["total"]==1
                assert c.get(base+"pedidos?mes=2026-12").json()["total"]==2
                assert c.get(base+"entregas?estado=SIN_ASIGNAR").json()["total"]==1
                assert c.get(base+"entregas?estado=SIN_ASIGNAR&mes=2026-12").json()["total"]==0
                assert c.get(base+"pedidos?mes=2026-13").status_code==422
                assert c.get(base+"inexistente").status_code==422
                assert c.get(base+"usuarios?limite=1000").status_code==422
                resumen=c.get("/admin/plataforma/periodo?mes=2026-12").json()
                assert resumen["pedidos"]==2 and resumen["entregados"]==1 and resumen["cancelados"]==1
                assert Decimal(resumen["importe_pedidos_entregados"])==Decimal("100")
                assert resumen["cobros"]==[{"moneda":"ARS","cantidad":1,"importe":"100.00"}]
                a="/admin/analytics/"
                assert c.get(a+"pedidos-por-estado?mes=2026-12").json()["total"]==2
                evolucion=c.get(a+"pedidos-por-dia?mes=2026-12").json()
                assert evolucion["total"]==2 and evolucion["evolucion"][0]=={"fecha":"2026-12-01","cantidad":1}
                assert c.get(a+"pedidos-boxplot?mes=2026-12").json()["cantidad"]==2
                assert c.get(a+"pedidos-frecuencias?mes=2026-12").json()["cantidad"]==2
                assert c.get(a+"productos-ventas?mes=2026-12").json()["total_unidades"]==2
                assert c.get(a+"resumen?mes=2026-12").json()["pedidos_total"]==2
    finally:
        engine.dispose()


def test_analytics_mes_postgresql():
    import os
    from uuid import uuid4
    from sqlalchemy import text
    from sqlalchemy.engine import make_url
    from controllers.analytics_controller import obtener_estadisticas_importes, obtener_pedidos_por_dia

    url=os.getenv("TEST_DATABASE_URL")
    if not url:
        pytest.skip("PostgreSQL de integración no configurado")
    parsed=make_url(url)
    if parsed.get_backend_name()!="postgresql" or parsed.database!="miniloop_test":
        pytest.fail("Se requiere PostgreSQL miniloop_test")
    schema="analytics_"+uuid4().hex
    admin_engine=create_engine(url)
    isolated=None
    try:
        with admin_engine.begin() as conn:
            conn.execute(text(f'CREATE SCHEMA "{schema}"'))
        isolated=create_engine(url,connect_args={"options":f"-csearch_path={schema}"})
        Base.metadata.create_all(isolated,tables=[m.__table__ for m in (Usuario,Zona,Comercio,Pedido)])
        with isolated.begin() as conn:
            conn.execute(Usuario.__table__.insert(),dict(id=1,nombre="Prueba",email="a@example.test",password_hash="ficticio",estado="ACTIVO"))
            conn.execute(Comercio.__table__.insert(),dict(id=1,nombre="Prueba",categoria="Kiosco",direccion="Ficticia",estado="ACTIVO"))
            conn.execute(Pedido.__table__.insert(),[
                dict(usuario_id=1,comercio_id=1,total=100,fecha_creacion=datetime(2026,12,1,3,tzinfo=UTC)),
                dict(usuario_id=1,comercio_id=1,total=300,fecha_creacion=datetime(2026,12,2,3,tzinfo=UTC)),
                dict(usuario_id=1,comercio_id=1,total=999,fecha_creacion=datetime(2026,12,1,2,59,tzinfo=UTC)),
            ])
        with Session(isolated) as db:
            r=obtener_estadisticas_importes(db,"2026-12")
            assert r["cantidad"]==2 and r["media"]==200 and r["mediana"]==200
            assert r["q1"]==150 and r["q3"]==250 and r["desviacion_estandar"]==100
            d=obtener_pedidos_por_dia(db,"2026-12")
            assert d["total"]==2 and d["evolucion"][:2]==[{"fecha":"2026-12-01","cantidad":1},{"fecha":"2026-12-02","cantidad":1}]
    finally:
        if isolated is not None:
            isolated.dispose()
        try:
            with admin_engine.begin() as conn:
                conn.execute(text(f'DROP SCHEMA IF EXISTS "{schema}" CASCADE'))
        finally:
            admin_engine.dispose()
