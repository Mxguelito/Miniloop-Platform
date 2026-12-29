from datetime import timedelta
from decimal import Decimal
from uuid import uuid4

import pytest
from fastapi import FastAPI, HTTPException
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, select
from sqlalchemy.orm import Session
from sqlalchemy.pool import StaticPool

from database import Base, get_db
from dependencies.auth_dependency import get_current_user
from models.auditoria_admin import AuditoriaAdmin
from models.usuario import Usuario
from models.zona import Zona
from models.comercio import Comercio
from models.producto import Producto
from models.foto_producto import FotoProducto
from models.usuario_comercio import UsuarioComercio
from models.venta_presencial import VentaPresencial, VentaPresencialItem
from models.pedido import Pedido
from models.pedido_item import PedidoItem
from models.entrega import Entrega
from models.incidencia_entrega import IncidenciaEntrega
from models.ganancia_repartidor import GananciaRepartidor
from models.valoracion_comercio import ValoracionComercio
from models.repartidor import Repartidor
from schemas.venta_presencial import VentaCreate
from schemas.pedido import PedidoCreate
from services.venta_presencial_service import VentaPresencialService, ahora, fecha_local
from services.pedido_service import PedidoService
from controllers.venta_presencial_controller import router as ventas_router
from controllers.producto_controller import router as productos_router


@pytest.fixture
def db():
    engine = create_engine("sqlite:///:memory:", poolclass=StaticPool,
        connect_args={"check_same_thread": False})
    Base.metadata.create_all(engine, tables=[m.__table__ for m in (
        Usuario, Zona, Comercio, Producto, UsuarioComercio, VentaPresencial, VentaPresencialItem,
        Pedido, PedidoItem, Entrega, Repartidor, FotoProducto, IncidenciaEntrega, GananciaRepartidor, ValoracionComercio, AuditoriaAdmin)])
    try:
        with Session(engine) as session:
            session.add_all([Usuario(id=i, nombre=f"Usuario {i}", email=f"v{i}@example.test", password_hash="ficticio") for i in (1,2,3)])
            session.add(Zona(id=1,nombre="Zona ficticia"))
            session.add_all([Comercio(id=i,nombre=f"Local {i}",categoria="Almacén",direccion="Ficticia",zona_id=1) for i in (1,2)])
            session.add_all([UsuarioComercio(usuario_id=i,comercio_id=i,rol="PROPIETARIO") for i in (1,2)])
            session.add_all([Producto(id=i,comercio_id=i,nombre=f"Producto {i}",precio=Decimal("25.50"),stock=5) for i in (1,2)])
            session.commit()
            yield session
    finally:
        engine.dispose()


def datos(id=1, cantidad=2, precio="25.50", uuid=None, medio="EFECTIVO"):
    return VentaCreate(operacion_id=uuid or uuid4(), medio_pago=medio,
        total_confirmado=Decimal(precio)*cantidad,
        items=[{"producto_id":id,"cantidad":cantidad,"precio_unitario":precio}])


def test_venta_descontar_stock_y_reintento_idempotente(db):
    s=VentaPresencialService(db)
    d=datos()
    v=s.crear(1,1,d)
    assert v.total==Decimal("51.00")
    assert s.crear(1,1,d).id==v.id
    assert db.get(Producto,1).stock==3
    resumen=s.listar(1,1)
    assert resumen.total_cobrado==Decimal("51.00")
    assert resumen.cantidad==1
    assert resumen.por_medio=={"EFECTIVO":Decimal("51.00")}
    with pytest.raises(HTTPException) as e:
        s.crear(1,1,datos(uuid=d.operacion_id,medio="TARJETA"))
    assert e.value.status_code==409
    assert db.scalars(select(Pedido)).all()==[]
    assert [(a.accion,a.objeto_id) for a in db.scalars(select(AuditoriaAdmin))]==[("VENTA_PRESENCIAL_CREADA",v.id)]


def test_rechazar_precio_stock_y_producto_ajeno_sin_modificar(db):
    s=VentaPresencialService(db)
    for d in (datos(precio="20"),datos(cantidad=6),datos(id=2)):
        with pytest.raises(HTTPException) as e:
            s.crear(1,1,d)
        assert e.value.status_code==409
    assert db.get(Producto,1).stock==5
    assert db.get(Producto,2).stock==5
    assert db.scalars(select(VentaPresencial)).all()==[]
    assert db.scalars(select(AuditoriaAdmin)).all()==[]


def test_historial_conserva_nombre_precio_y_anulacion(db):
    s=VentaPresencialService(db)
    v=s.crear(1,1,datos())
    p=db.get(Producto,1);p.nombre="Nombre nuevo";p.precio=Decimal("50");db.commit()
    assert s.listar(1,1).ventas[0].items[0].nombre=="Producto 1"
    assert s.listar(1,1).ventas[0].items[0].precio_unitario==Decimal("25.50")
    s.anular(1,1,v.id,"Registro equivocado")
    assert db.get(Producto,1).stock==5
    assert s.listar(1,1).total_cobrado==0
    assert s.listar(1,1).ventas[0].motivo_anulacion=="Registro equivocado"
    with pytest.raises(HTTPException):
        s.anular(1,1,v.id,"Otro intento")
    assert db.get(Producto,1).stock==5
    eventos=list(db.scalars(select(AuditoriaAdmin).order_by(AuditoriaAdmin.id)))
    assert [(a.actor_id,a.accion,a.objeto_id) for a in eventos]==[(1,"VENTA_PRESENCIAL_CREADA",v.id),(1,"VENTA_PRESENCIAL_ANULADA",v.id)]


def test_anulacion_fuera_del_dia_rechazada(db):
    s=VentaPresencialService(db);v=s.crear(1,1,datos())
    registro=db.get(VentaPresencial,v.id);registro.fecha=fecha_local(ahora())-timedelta(days=1);db.commit()
    with pytest.raises(HTTPException):
        s.anular(1,1,v.id,"Registro equivocado")
    assert db.get(Producto,1).stock==3
    assert s.listar(1,1,registro.fecha).total_cobrado==Decimal("51.00")


def test_permisos_ventas_y_productos_http(db):
    app=FastAPI();app.include_router(ventas_router);app.include_router(productos_router)
    app.dependency_overrides[get_db]=lambda:db
    usuario=db.get(Usuario,1)
    app.dependency_overrides[get_current_user]=lambda:usuario
    venta_url="/comercios/1/ventas-presenciales";prod_url="/comercios/1/productos"
    with TestClient(app) as client:
        assert client.post(venta_url,json=datos().model_dump(mode="json")).status_code==201
        r=client.get(venta_url)
        assert r.status_code==200 and r.headers["Cache-Control"]=="private, no-store"
        usuario=db.get(Usuario,2)
        assert client.get(venta_url).status_code==403
        assert client.post(venta_url,json=datos().model_dump(mode="json")).status_code==403
        assert client.post(venta_url+"/1/anular",json={"motivo":"Intento ajeno"}).status_code==403
        payload={"nombre":"Falso","precio":"1","stock":99,"stock_esperado":5}
        assert client.post(prod_url,json=payload).status_code==403
        assert client.put(prod_url+"/1",json=payload).status_code==403
        assert client.patch(prod_url+"/1/desactivar").status_code==403
        assert client.get(prod_url).status_code==200
        usuario=db.get(Usuario,1)
        assert client.post(prod_url,json=payload).status_code==201
        assert client.put(prod_url+"/2",json=payload).status_code==404
        assert client.put(prod_url+"/1",json=payload).status_code==409
    assert db.get(Producto,1).stock==3
    assert db.get(Producto,1).nombre=="Producto 1"
    assert [(e.actor_id,e.accion) for e in db.scalars(select(AuditoriaAdmin).order_by(AuditoriaAdmin.id))]==[(1,"VENTA_PRESENCIAL_CREADA"),(1,"PRODUCTO_CREADO")]


def test_pedido_retiro_y_venta_presencial_comparten_stock(db):
    ventas=VentaPresencialService(db);pedidos=PedidoService(db)
    v=ventas.crear(1,1,datos(cantidad=2))
    p=pedidos.crear(3,1,PedidoCreate(items=[{"producto_id":1,"cantidad":3}]))
    assert db.get(Producto,1).stock==0
    with pytest.raises(HTTPException):
        ventas.crear(1,1,datos(cantidad=1))
    pedidos.cancelar(p.id,3)
    assert db.get(Producto,1).stock==3
    with pytest.raises(HTTPException):
        pedidos.cancelar(p.id,3)
    assert db.get(Producto,1).stock==3
    p2=pedidos.crear(3,1,PedidoCreate(items=[{"producto_id":1,"cantidad":1}]))
    for estado in ("PREPARANDO","LISTO","ENTREGADO"):
        assert pedidos.cambiar_estado(p2.id,estado,1).estado==estado
    assert ventas.listar(1,1).total_cobrado==v.total
    assert db.get(Producto,1).stock==2


def test_pedido_idempotente_y_precio_confirmado(db):
    s=PedidoService(db)
    d=PedidoCreate(operacion_id=uuid4(),items=[{"producto_id":1,"cantidad":2,"precio_unitario":"25.50"}])
    p=s.crear(3,1,d)
    assert s.crear(3,1,d).id==p.id
    assert db.get(Producto,1).stock==3
    with pytest.raises(HTTPException) as exc:
        s.crear(3,1,d.model_copy(update={"tipo_entrega":"DELIVERY","destino":"Dirección ficticia"}))
    assert exc.value.status_code==409
    with pytest.raises(HTTPException) as exc:
        s.crear(3,1,PedidoCreate(operacion_id=uuid4(),items=[{"producto_id":1,"cantidad":1,"precio_unitario":"20.00"}]))
    assert exc.value.status_code==409
    assert db.get(Producto,1).stock==3
    assert len(db.scalars(select(Pedido)).all())==1


def test_venta_y_pedido_ultimo_stock_postgresql():
    import os
    from concurrent.futures import ThreadPoolExecutor
    from threading import Barrier
    from sqlalchemy import text
    url=os.getenv("TEST_DATABASE_URL")
    if not url:
        pytest.skip("PostgreSQL de integración no configurado")
    engine=create_engine(url)
    if engine.dialect.name!="postgresql" or engine.url.database!="miniloop_test":
        engine.dispose();pytest.fail("Se requiere PostgreSQL miniloop_test")
    schema="venta_"+uuid4().hex
    scoped=engine.execution_options(schema_translate_map={None:schema})
    try:
        with engine.begin() as c:
            c.execute(text(f"CREATE SCHEMA {schema}"))
        Base.metadata.create_all(scoped,tables=[m.__table__ for m in (
            Usuario,Zona,Comercio,UsuarioComercio,Producto,Pedido,PedidoItem,VentaPresencial,VentaPresencialItem,AuditoriaAdmin)])
        with Session(scoped) as session:
            session.add_all([Usuario(id=i,nombre=f"Persona {i}",email=f"s{i}@example.test",password_hash="ficticio") for i in (1,2)])
            session.add(Zona(id=1,nombre="Zona prueba"));session.flush()
            session.add(Comercio(id=1,nombre="Local",categoria="Almacén",direccion="Ficticia",zona_id=1));session.flush()
            session.add(UsuarioComercio(usuario_id=1,comercio_id=1,rol="PROPIETARIO"))
            session.add(Producto(id=1,comercio_id=1,nombre="Último",precio=Decimal("25.50"),stock=1));session.commit()
        barrera=Barrier(2,timeout=10)
        def operar(presencial):
            with Session(scoped) as session:
                barrera.wait()
                try:
                    if presencial:
                        VentaPresencialService(session).crear(1,1,datos(cantidad=1))
                    else:
                        PedidoService(session).crear(2,1,PedidoCreate(items=[{"producto_id":1,"cantidad":1}]))
                    return 201
                except HTTPException as exc:
                    return exc.status_code
        with ThreadPoolExecutor(max_workers=2) as pool:
            respuestas=list(pool.map(operar,(True,False)))
        assert respuestas.count(201)==1
        assert any(r in (400,409) for r in respuestas)
        with Session(scoped) as session:
            assert session.get(Producto,1).stock==0
            assert len(session.scalars(select(VentaPresencial)).all())+len(session.scalars(select(Pedido)).all())==1
    finally:
        with engine.begin() as c:
            c.execute(text(f"DROP SCHEMA IF EXISTS {schema} CASCADE"))
        engine.dispose()


def test_resumen_comercial_cobros_pedidos_y_stock(db, monkeypatch):
    from datetime import UTC, date, datetime
    from services.resumen_comercial_service import ResumenComercialService

    instante = datetime(2026, 12, 20, 12, tzinfo=UTC)
    monkeypatch.setattr("services.venta_presencial_service.ahora", lambda: instante)
    monkeypatch.setattr("services.resumen_comercial_service.ahora", lambda: instante)
    ventas = VentaPresencialService(db)
    ventas.crear(1, 1, datos(cantidad=2))
    ventas.crear(2, 2, datos(id=2, cantidad=2))
    instante = datetime(2026, 12, 21, 12, tzinfo=UTC)
    ventas.crear(1, 1, datos(cantidad=1, medio="TRANSFERENCIA"))
    anulada = ventas.crear(1, 1, datos(cantidad=1))
    ventas.anular(1, 1, anulada.id, "Registro equivocado")
    instante = datetime(2026, 12, 22, 12, tzinfo=UTC)
    db.add_all([
        Producto(id=3, comercio_id=1, nombre="Agotado", precio=5, stock=0),
        Producto(id=4, comercio_id=1, nombre="Inactivo", precio=5, stock=0, estado="INACTIVO"),
        Producto(id=5, comercio_id=1, nombre="Disponible", precio=5, stock=10),
    ])
    for comercio, usuario, estado, fecha in [
        (1, 3, "ENTREGADO", datetime(2026, 12, 20, 2, 59, tzinfo=UTC)),
        (1, 3, "ENTREGADO", datetime(2026, 12, 20, 3, tzinfo=UTC)),
        (1, 3, "ENTREGADO", datetime(2026, 12, 21, 12, tzinfo=UTC)),
        (1, 3, "CANCELADO", datetime(2026, 12, 21, 12, tzinfo=UTC)),
        (1, 3, "PENDIENTE", datetime(2026, 12, 19, 12, tzinfo=UTC)),
        (1, 3, "PENDIENTE", datetime(2026, 12, 23, 3, tzinfo=UTC)),
        (2, 3, "ENTREGADO", datetime(2026, 12, 21, 12, tzinfo=UTC)),
    ]:
        pedido=Pedido(comercio_id=comercio, usuario_id=usuario, estado=estado, fecha_creacion=fecha, total=Decimal("25.50"))
        db.add(pedido);db.flush()
        db.add(PedidoItem(pedido_id=pedido.id, producto_id=comercio, cantidad=1, precio_unitario=Decimal("25.50"), subtotal=Decimal("25.50")))
    db.get(Producto, 1).precio = Decimal("100")
    db.commit()

    s = ResumenComercialService(db)
    r = s.obtener(1, 1, date(2026, 12, 20), date(2026, 12, 22), 2)
    assert r.ventas_presenciales == 2 and r.ventas_anuladas == 1
    assert r.cobros_presenciales == Decimal("76.50")
    assert r.ticket_promedio == Decimal("38.25")
    assert r.por_medio == {"EFECTIVO": Decimal("51.00"), "TRANSFERENCIA": Decimal("25.50")}
    assert [d.total for d in r.cobros_por_dia] == [Decimal("51.00"), Decimal("25.50"), 0]
    assert r.productos_mas_vendidos[0].unidades == 3
    assert r.productos_mas_vendidos[0].total == Decimal("76.50")
    assert r.pedidos_creados == 3 and r.pedidos_entregados == 2 and r.pedidos_cancelados == 1
    assert r.clientes_atendidos == 1 and r.importe_pedidos_entregados == Decimal("51.00")
    assert r.clientes_recurrentes == 1
    assert [(p.producto_id,p.unidades,p.total) for p in r.productos_mas_pedidos] == [(1,2,Decimal("51.00"))]
    assert r.pedidos_abiertos == 2
    assert (r.productos_activos, r.productos_agotados, r.productos_stock_bajo) == (3, 1, 1)
    assert [(a.producto_id, a.stock) for a in r.alertas_stock] == [(3, 0), (1, 2)]
    assert len(s.obtener(1, 1, umbral_stock=0).alertas_stock) == 1


def test_resumen_comercial_permisos_periodo_y_cache(db):
    from controllers.resumen_comercial_controller import router
    app = FastAPI()
    app.include_router(router)
    app.dependency_overrides[get_db] = lambda: db
    usuario = db.get(Usuario, 1)
    app.dependency_overrides[get_current_user] = lambda: usuario
    url = "/comercios/1/resumen-comercial"
    with TestClient(app) as client:
        r = client.get(url)
        assert r.status_code == 200 and r.headers["Cache-Control"] == "private, no-store"
        assert len(r.json()["cobros_por_dia"]) == 7
        assert Decimal(r.json()["cobros_presenciales"]) == 0
        assert client.get(url + "?desde=2020-01-01").status_code == 422
        assert client.get(url + "?desde=2020-01-01&hasta=2020-04-01").status_code == 422
        assert client.get(url + "?desde=2020-01-02&hasta=2020-01-01").status_code == 422
        assert client.get(url + "?umbral_stock=-1").status_code == 422
        usuario = db.get(Usuario, 2)
        assert client.get(url).status_code == 403
        usuario = db.get(Usuario, 3)
        assert client.get(url).status_code == 403


def test_cotizacion_delivery_y_costo_confirmado(db):
    from controllers.catalogo_cliente_controller import router as catalogo_router
    from controllers.pedido_controller import router as pedido_router
    from strategies.delivery_strategy import COSTO_DELIVERY

    app=FastAPI()
    app.include_router(catalogo_router)
    app.include_router(pedido_router)
    app.dependency_overrides[get_db]=lambda:db
    usuario=db.get(Usuario,3)
    app.dependency_overrides[get_current_user]=lambda:usuario
    url="/comercios/1/cotizacion-delivery"
    pedido_url="/comercios/1/pedidos"
    payload={"operacion_id":str(uuid4()),"items":[{"producto_id":1,"cantidad":2,"precio_unitario":"25.50"}],
             "tipo_entrega":"DELIVERY","destino":"Dirección ficticia","costo_delivery_esperado":str(COSTO_DELIVERY)}
    with TestClient(app) as client:
        r=client.get(url)
        assert r.status_code==200 and r.headers["Cache-Control"]=="private, no-store"
        assert not r.json()["disponible"]
        assert client.post(pedido_url,json=payload).status_code==400
        assert db.get(Producto,1).stock==5
        db.add(Repartidor(usuario_id=2,zona_id=1,transporte="BICICLETA",disponibilidad="DISPONIBLE"))
        db.commit()
        r=client.get(url).json()
        assert r["disponible"] and Decimal(r["costo"])==COSTO_DELIVERY
        assert client.post(pedido_url,json={**payload,"costo_delivery_esperado":"1"}).status_code==409
        assert db.get(Producto,1).stock==5
        r=client.post(pedido_url,json=payload)
        assert r.status_code==201, r.text
        assert Decimal(r.json()["total"])==Decimal("51.00")+COSTO_DELIVERY
        pedido_id=r.json()["id"]
        entrega=db.scalar(select(Entrega).where(Entrega.pedido_id==pedido_id))
        assert entrega.costo_delivery==COSTO_DELIVERY and db.get(Producto,1).stock==3
        assert client.post(pedido_url,json=payload).json()["id"]==pedido_id
        assert db.get(Producto,1).stock==3 and len(db.scalars(select(Entrega)).all())==1
        assert client.post(pedido_url,json={**payload,"costo_delivery_esperado":"1"}).status_code==409
        db.get(Zona,1).estado="INACTIVA"
        db.commit()
        assert not client.get(url).json()["disponible"]
        assert client.post(pedido_url,json={**payload,"operacion_id":str(uuid4())}).status_code==400
        assert client.post(pedido_url,json=payload).json()["id"]==pedido_id
        assert db.get(Producto,1).stock==3


def test_delivery_privacidad_y_fallback_sin_repartidor(db):
    from datetime import UTC, datetime
    from controllers.entrega_controller import router as entregas_router
    from controllers.pedido_controller import router as pedido_router
    from strategies.delivery_strategy import COSTO_DELIVERY

    db.add(Repartidor(usuario_id=2,zona_id=1,transporte="BICICLETA",disponibilidad="DISPONIBLE"))
    db.commit()
    repartidor=db.scalar(select(Repartidor))
    service=PedidoService(db)
    def crear():
        p=service.crear(3,1,PedidoCreate(items=[{"producto_id":1,"cantidad":1}],
            tipo_entrega="DELIVERY",destino="Dirección ficticia privada",costo_delivery_esperado=COSTO_DELIVERY))
        service.cambiar_estado(p.id,"PREPARANDO",1)
        e=db.scalar(select(Entrega).where(Entrega.pedido_id==p.id))
        e.fecha_publicacion=datetime.now(UTC)-timedelta(minutes=11)
        db.commit()
        return p.id,e.id
    pedido_id,entrega_id=crear()
    app=FastAPI()
    app.include_router(entregas_router)
    app.include_router(pedido_router)
    app.dependency_overrides[get_db]=lambda:db
    usuario=db.get(Usuario,2)
    app.dependency_overrides[get_current_user]=lambda:usuario
    entrega_url=f"/entregas/{entrega_id}"
    pedido_url=f"/pedidos/{pedido_id}"
    resolver=entrega_url+"/resolver-sin-repartidor"
    with TestClient(app) as client:
        assert client.get(entrega_url).status_code==403
        assert client.patch(resolver,json={"opcion":"RETIRO"}).status_code==403
        usuario=db.get(Usuario,1)
        assert client.get(entrega_url).status_code==200
        usuario=db.get(Usuario,3)
        r=client.get(pedido_url)
        assert r.status_code==200 and r.headers["Cache-Control"]=="private, no-store"
        assert r.json()["estado_entrega"]=="SIN_REPARTIDOR"
        assert Decimal(r.json()["costo_envio"])==COSTO_DELIVERY
        assert db.get(Entrega,entrega_id).estado=="PENDIENTE"  # solo lectura
        r=client.patch(resolver,json={"opcion":"RETIRO"})
        assert r.status_code==200, r.text
        assert client.patch(resolver,json={"opcion":"RETIRO"}).status_code==409
        p=client.get(pedido_url).json()
        assert p["tipo_entrega"]=="RETIRO" and Decimal(p["total"])==Decimal("25.50")
        assert db.get(Producto,1).stock==4
        assert client.patch(pedido_url+"/cancelar").status_code==200
        assert db.get(Producto,1).stock==5
        pedido2,entrega2=crear()
        url2=f"/entregas/{entrega2}/resolver-sin-repartidor"
        assert client.patch(url2,json={"opcion":"CANCELAR"}).status_code==200
        assert client.patch(url2,json={"opcion":"CANCELAR"}).status_code==409
        assert db.get(Producto,1).stock==5
        assert db.get(Pedido,pedido2).estado=="CANCELADO"
        pedido3,entrega3=crear()
        e=db.get(Entrega,entrega3)
        e.estado="ASIGNADA";e.repartidor_id=repartidor.id
        db.commit()
        usuario=db.get(Usuario,2)
        assert client.get(f"/entregas/{entrega3}").status_code==200
        usuario=db.get(Usuario,3)
        assert client.patch(f"/entregas/{entrega3}/resolver-sin-repartidor",json={"opcion":"CANCELAR"}).status_code==409
        assert db.get(Producto,1).stock==4


def test_cancelacion_y_fallback_simultaneos_postgresql():
    import os
    from concurrent.futures import ThreadPoolExecutor
    from datetime import UTC, datetime
    from threading import Barrier
    from sqlalchemy import text
    from services.entrega_service import EntregaService

    url=os.getenv("TEST_DATABASE_URL")
    if not url:
        pytest.skip("PostgreSQL de integración no configurado")
    engine=create_engine(url)
    if engine.dialect.name!="postgresql" or engine.url.database!="miniloop_test":
        engine.dispose();pytest.fail("Se requiere PostgreSQL miniloop_test")
    schema="fallback_"+uuid4().hex
    scoped=engine.execution_options(schema_translate_map={None:schema})
    try:
        with engine.begin() as conn:
            conn.execute(text(f"CREATE SCHEMA {schema}"))
        Base.metadata.create_all(scoped,tables=[m.__table__ for m in (
            Usuario,Zona,Comercio,UsuarioComercio,Producto,Pedido,PedidoItem,Repartidor,Entrega,AuditoriaAdmin)])
        with Session(scoped) as session:
            session.add(Usuario(id=1,nombre="Cliente",email="fallback@example.test",password_hash="ficticio"))
            session.add(Zona(id=1,nombre="Zona prueba"));session.flush()
            session.add(Comercio(id=1,nombre="Local",categoria="Almacén",direccion="Ficticia",zona_id=1));session.flush()
            session.add(Producto(id=1,comercio_id=1,nombre="Reservado",precio=Decimal("25.50"),stock=0))
            session.add(Pedido(id=1,usuario_id=1,comercio_id=1,estado="PREPARANDO",tipo_entrega="DELIVERY",total=Decimal("2025.50")))
            session.flush()
            session.add(PedidoItem(pedido_id=1,producto_id=1,cantidad=1,precio_unitario=Decimal("25.50"),subtotal=Decimal("25.50")))
            session.add(Entrega(id=1,pedido_id=1,zona_id=1,destino="Ficticio",estado="PENDIENTE",
                costo_delivery=Decimal("2000"),ganancia_repartidor=Decimal("1000"),
                fecha_publicacion=datetime.now(UTC)-timedelta(minutes=11)))
            session.commit()
        barrera=Barrier(2,timeout=10)
        def operar(fallback):
            with Session(scoped) as session:
                barrera.wait()
                try:
                    if fallback:
                        EntregaService(session).resolver_sin_repartidor(1,1,"CANCELAR")
                    else:
                        PedidoService(session).cancelar(1,1)
                    return 200
                except HTTPException as exc:
                    return exc.status_code
        with ThreadPoolExecutor(max_workers=2) as pool:
            resultados=list(pool.map(operar,(True,False)))
        assert resultados.count(200)==1 and any(r in (400,409) for r in resultados)
        with Session(scoped) as session:
            assert session.get(Producto,1).stock==1
            assert session.get(Pedido,1).estado=="CANCELADO"
            assert session.get(Entrega,1).estado=="CANCELADA"
    finally:
        with engine.begin() as conn:
            conn.execute(text(f"DROP SCHEMA IF EXISTS {schema} CASCADE"))
        engine.dispose()


def test_ficha_y_foto_de_producto_publica_sin_stock_ni_metadatos(db):
    from io import BytesIO
    from PIL import Image
    from services.foto_producto_service import MAX_BYTES

    app=FastAPI();app.include_router(productos_router)
    app.dependency_overrides[get_db]=lambda:db
    usuario=db.get(Usuario,1)
    app.dependency_overrides[get_current_user]=lambda:usuario
    url="/comercios/1/productos/1"
    payload={"nombre":"Producto de prueba","precio":"25.50","stock":5,"stock_esperado":5,
             "categoria_producto":"  Almacén  ","presentacion":"500 g","descripcion":"Ficha de prueba"}
    foto=BytesIO()
    imagen=Image.new("RGB",(1200,600),"#c9c1a0")
    exif=imagen.getexif();exif[270]="Metadato ficticio que debe desaparecer"
    imagen.save(foto,"JPEG",exif=exif)
    archivo=foto.getvalue()
    with TestClient(app) as client:
        r=client.put(url,json=payload)
        assert r.status_code==200 and r.json()["categoria_producto"]=="Almacén"
        # Un cliente API viejo no debe borrar detalles que no envió.
        r=client.put(url,json={k:v for k,v in payload.items() if k not in ("categoria_producto","presentacion","descripcion")})
        assert r.json()["presentacion"]=="500 g"
        assert client.get(url+"/foto").status_code==404
        assert client.put(url+"/foto",files={"archivo":("x.svg",b"<svg/>","image/svg+xml")}).status_code==422
        assert client.put(url+"/foto",files={"archivo":("x.jpg",b"x"*(MAX_BYTES+1),"image/jpeg")}).status_code==413
        usuario=db.get(Usuario,2)
        assert client.put(url+"/foto",files={"archivo":("foto.jpg",archivo,"image/jpeg")}).status_code==403
        assert client.delete(url+"/foto").status_code==403
        usuario=db.get(Usuario,1)
        assert client.put("/comercios/1/productos/2/foto",files={"archivo":("foto.jpg",archivo,"image/jpeg")}).status_code==404
        r=client.put(url+"/foto",files={"archivo":("foto.jpg",archivo,"image/jpeg")})
        assert r.status_code==200 and len(r.json()["foto_version"])==64
        version=r.json()["foto_version"]
        assert client.put(url+"/foto",files={"archivo":("foto.jpg",archivo,"image/jpeg")}).status_code==200
        assert "contenido" not in r.json()
        r=client.get(url+"/foto")
        assert r.status_code==200 and r.headers["Content-Type"]=="image/webp"
        assert r.headers["X-Content-Type-Options"]=="nosniff"
        assert r.headers["ETag"]==f'"{version}"'
        with Image.open(BytesIO(r.content)) as optimizada:
            assert optimizada.size==(720,360) and not optimizada.getexif()
        assert db.get(Producto,1).stock==5 and db.get(Producto,1).precio==Decimal("25.50")
        assert client.get("/comercios/2/productos/1/foto").status_code==404
        assert client.delete(url+"/foto").json()["foto_version"] is None
        assert client.get(url+"/foto").status_code==404
        assert client.put(url+"/foto",files={"archivo":("foto.jpg",archivo,"image/jpeg")}).status_code==200
        assert client.patch(url+"/desactivar").status_code==200
        assert client.get(url+"/foto").status_code==404
        assert client.put(url+"/foto",files={"archivo":("foto.jpg",archivo,"image/jpeg")}).status_code==409
        assert client.delete(url+"/foto").status_code==200
    assert db.get(FotoProducto,1) is None
    eventos = db.scalars(select(AuditoriaAdmin).where(AuditoriaAdmin.accion.in_(
        ["PRODUCTO_FOTO_MODIFICADA", "PRODUCTO_FOTO_ELIMINADA"])).order_by(AuditoriaAdmin.id)).all()
    assert [(e.accion, e.actor_id, e.objeto_id) for e in eventos] == [
        ("PRODUCTO_FOTO_MODIFICADA", 1, 1), ("PRODUCTO_FOTO_ELIMINADA", 1, 1),
        ("PRODUCTO_FOTO_MODIFICADA", 1, 1), ("PRODUCTO_FOTO_ELIMINADA", 1, 1)]


def test_delivery_flujo_integral_api_y_codigos_privados(db):
    from controllers.catalogo_cliente_controller import router as catalogo_router
    from controllers.entrega_controller import router as entregas_router
    from controllers.pedido_controller import router as pedido_router
    from services.repartidor_service import RepartidorService
    from strategies.delivery_strategy import COSTO_DELIVERY
    db.add_all([Repartidor(usuario_id=i,zona_id=1,transporte="BICI",disponibilidad="DISPONIBLE") for i in (1,3)])
    db.commit()
    usuario=db.get(Usuario,3)
    app=FastAPI();app.include_router(catalogo_router);app.include_router(entregas_router);app.include_router(pedido_router)
    app.dependency_overrides[get_db]=lambda:db
    app.dependency_overrides[get_current_user]=lambda:usuario
    payload={"operacion_id":str(uuid4()),"items":[{"producto_id":1,"cantidad":2,"precio_unitario":"25.50"}],
             "tipo_entrega":"DELIVERY","destino":"Destino privado ficticio","costo_delivery_esperado":str(COSTO_DELIVERY),"zona_destino_id":1}
    with TestClient(app) as client:
        assert not client.get("/comercios/1/cotizacion-delivery").json()["disponible"]
        assert client.post("/comercios/1/pedidos",json=payload).status_code==400
        assert db.get(Producto,1).stock==5
        db.add(Repartidor(usuario_id=2,zona_id=1,transporte="BICI",disponibilidad="DISPONIBLE"));db.commit()
        cot=client.get("/comercios/1/cotizacion-delivery").json();assert cot["disponible"] and cot["zona_id"]==1
        assert client.post("/comercios/1/pedidos",json={**payload,"zona_destino_id":2}).status_code==409
        assert client.post("/comercios/1/pedidos",json={**payload,"costo_delivery_esperado":str(COSTO_DELIVERY+Decimal("1"))}).status_code==409
        assert db.get(Producto,1).stock==5
        respuesta=client.post("/comercios/1/pedidos",json=payload);assert respuesta.status_code==201,respuesta.text
        assert Decimal(str(respuesta.json()["total"]))==Decimal("51.00")+COSTO_DELIVERY
        repetido=client.post("/comercios/1/pedidos",json=payload)
        assert repetido.status_code==201 and repetido.json()["id"]==respuesta.json()["id"]
        assert db.get(Producto,1).stock==3
        pid=respuesta.json()["id"];ent=db.scalar(select(Entrega).where(Entrega.pedido_id==pid));eid=ent.id
        assert client.post("/comercios/1/pedidos",json={**payload,"zona_destino_id":2}).status_code==409
        base=f"/entregas/{eid}"
        assert client.get(base+"/codigo-final").status_code==409
        usuario=db.get(Usuario,2)
        assert client.get("/entregas/disponibles").json()==[]
        usuario=db.get(Usuario,1)
        assert client.patch(f"/pedidos/{pid}/estado",json={"estado":"PREPARANDO"}).status_code==200
        assert client.get("/entregas/disponibles").json()==[] # dueño no puede repartir
        usuario=db.get(Usuario,3)
        assert client.get("/entregas/disponibles").json()==[] # comprador no puede repartir
        usuario=db.get(Usuario,2)
        r=client.get("/entregas/disponibles");assert r.status_code==200 and r.headers["Cache-Control"]=="private, no-store"
        oferta=r.json()[0];assert oferta["comercio_nombre"]=="Local 1" and oferta["comercio_direccion"]=="Ficticia" and "destino" not in oferta
        r=client.patch(base+"/aceptar");assert r.status_code==200,r.text
        assert r.json()["destino"]=="Destino privado ficticio" and r.json()["comercio_nombre"]=="Local 1"
        assert client.patch(base+"/aceptar").status_code==409
        with pytest.raises(HTTPException):RepartidorService(db).terminar_jornada(usuario)
        assert client.patch(base+"/llegar-comercio").status_code==200
        r=client.get(base+"/codigo-llegada");assert r.status_code==200 and r.headers["Cache-Control"]=="private, no-store"
        codigo=r.json()["codigo_llegada"]
        assert client.patch(base+"/confirmar-llegada",json={"codigo":codigo}).status_code==403
        usuario=db.get(Usuario,1)
        assert client.patch(base+"/confirmar-llegada",json={"codigo":codigo}).status_code==200
        usuario=db.get(Usuario,2)
        assert client.get(base+"/codigo-retiro").status_code==409
        assert client.get("/entregas/activa").json()["pedido_estado"]=="PREPARANDO"
        usuario=db.get(Usuario,1)
        assert client.patch(f"/pedidos/{pid}/estado",json={"estado":"LISTO"}).status_code==200
        usuario=db.get(Usuario,2)
        assert client.get("/entregas/activa").json()["pedido_estado"]=="LISTO"
        r=client.get(base+"/codigo-retiro");assert r.status_code==200,r.text
        codigo=r.json()["codigo_retiro"]
        usuario=db.get(Usuario,1)
        assert client.patch(base+"/confirmar-retiro",json={"codigo":codigo}).status_code==200
        usuario=db.get(Usuario,2)
        assert client.patch(base+"/iniciar-camino").status_code==200
        assert client.get(base+"/codigo-final").status_code==403
        assert client.patch(base+"/llegar-cliente").status_code==200
        usuario=db.get(Usuario,3)
        r=client.get(base+"/codigo-final");assert r.status_code==200 and r.headers["Cache-Control"]=="private, no-store"
        codigo=r.json()["codigo_final"]
        usuario=db.get(Usuario,2)
        r=client.patch(base+"/confirmar-final",json={"codigo":codigo});assert r.status_code==200,r.text
        assert client.patch(base+"/confirmar-final",json={"codigo":codigo}).status_code==409
        assert client.get("/entregas/activa").json() is None
        assert db.get(Pedido,pid).estado=="ENTREGADO" and db.get(Producto,1).stock==3
        eventos=list(db.scalars(select(AuditoriaAdmin).order_by(AuditoriaAdmin.id)))
        assert sum(e.accion=="PEDIDO_CREADO" for e in eventos)==1
        assert "DELIVERY_ENTREGA_ENTREGADO" in {e.accion for e in eventos}
        assert "DELIVERY_ENTREGA_RETIRADO" in {e.accion for e in eventos}
        ganancias=db.scalars(select(GananciaRepartidor)).all();assert len(ganancias)==1 and ganancias[0].monto==COSTO_DELIVERY*Decimal("0.50")
        assert db.scalar(select(Repartidor).where(Repartidor.usuario_id==2)).disponibilidad=="DISPONIBLE"


def test_delivery_reasignacion_reinicia_codigo_y_plazos(db):
    from services.entrega_service import EntregaService
    db.add(Repartidor(usuario_id=2,zona_id=1,transporte="BICI",disponibilidad="DISPONIBLE"));db.commit()
    pedidos=PedidoService(db);entregas=EntregaService(db)
    p=pedidos.crear(3,1,PedidoCreate(items=[{"producto_id":1,"cantidad":1}],tipo_entrega="DELIVERY",destino="Ficticio"))
    pedidos.cambiar_estado(p.id,"PREPARANDO",1)
    e=db.scalar(select(Entrega).where(Entrega.pedido_id==p.id));eid=e.id
    entregas.aceptar(eid,2);entregas.llegar_al_comercio(eid,2)
    e=db.get(Entrega,eid);codigo=e.codigo_llegada;e.extension_llegada_usada=1;db.commit()
    entregas.liberar(eid,2,"OTRO")
    e=entregas.aceptar(eid,2)
    assert e.codigo_llegada!=codigo and e.extension_llegada_usada==0 and e.fecha_llegada_comercio is None
    assert e.cantidad_liberaciones==1
    assert db.get(Producto,1).stock==4


def test_delivery_devolucion_inspeccion_y_stock_una_vez(db):
    from datetime import UTC, datetime
    from services.entrega_service import EntregaService
    db.add(Repartidor(usuario_id=2,zona_id=1,transporte="BICI",disponibilidad="DISPONIBLE"));db.commit()
    ps=PedidoService(db);es=EntregaService(db)
    p=ps.crear(3,1,PedidoCreate(items=[{"producto_id":1,"cantidad":2}],tipo_entrega="DELIVERY",destino="Ficticio"))
    ps.cambiar_estado(p.id,"PREPARANDO",1);eid=db.scalar(select(Entrega.id).where(Entrega.pedido_id==p.id))
    es.aceptar(eid,2);es.llegar_al_comercio(eid,2);es.confirmar_llegada(eid,1,es.obtener_codigo_llegada(eid,2)["codigo_llegada"])
    ps.cambiar_estado(p.id,"LISTO",1);es.confirmar_retiro(eid,1,es.obtener_codigo_retiro(eid,2)["codigo_retiro"])
    es.iniciar_camino(eid,2);es.llegar_al_cliente(eid,2)
    with pytest.raises(HTTPException) as exc:es.iniciar_devolucion(eid,2)
    assert exc.value.status_code==409
    db.rollback();e=db.get(Entrega,eid);e.fecha_llegada_cliente=datetime.now(UTC)-timedelta(minutes=11);db.commit()
    es.iniciar_devolucion(eid,2);es.llegar_devolucion_al_comercio(eid,2)
    es.confirmar_devolucion(eid,1,es.obtener_codigo_devolucion(eid,2)["codigo_devolucion"])
    assert db.get(Producto,1).stock==3
    es.inspeccionar_devolucion(eid,1,"OK")
    assert db.get(Producto,1).stock==5 and db.get(Pedido,p.id).estado=="CANCELADO"
    with pytest.raises(HTTPException):es.inspeccionar_devolucion(eid,1,"OK")
    assert db.get(Producto,1).stock==5 and db.scalars(select(GananciaRepartidor)).all()==[]


def test_delivery_aceptacion_y_jornada_concurrentes_postgresql():
    import os
    from concurrent.futures import ThreadPoolExecutor
    from datetime import UTC, datetime
    from threading import Barrier
    from sqlalchemy import text
    from services.entrega_service import EntregaService
    from services.repartidor_service import RepartidorService
    url=os.getenv("TEST_DATABASE_URL")
    if not url:pytest.skip("PostgreSQL de integración no configurado")
    engine=create_engine(url)
    if engine.dialect.name!="postgresql" or engine.url.database!="miniloop_test":
        engine.dispose();pytest.fail("Se requiere PostgreSQL miniloop_test")
    schema="jornada_"+uuid4().hex;scoped=engine.execution_options(schema_translate_map={None:schema})
    try:
        with engine.begin() as conn:conn.execute(text(f"CREATE SCHEMA {schema}"))
        Base.metadata.create_all(scoped,tables=[m.__table__ for m in (Usuario,Zona,Comercio,UsuarioComercio,Producto,Pedido,PedidoItem,Repartidor,Entrega,AuditoriaAdmin)])
        with Session(scoped) as session:
            session.add_all([Usuario(id=i,nombre=f"Usuario {i}",email=f"v{i}@example.test",password_hash="ficticio") for i in (1,2)])
            session.add(Zona(id=1,nombre="Zona prueba"));session.flush()
            session.add(Comercio(id=1,nombre="Local",categoria="Almacén",direccion="Ficticia",zona_id=1));session.flush()
            session.add(Repartidor(id=1,usuario_id=2,zona_id=1,transporte="BICI",disponibilidad="DISPONIBLE"))
            for i in (1,2):
                session.add(Pedido(id=i,usuario_id=1,comercio_id=1,estado="PREPARANDO",tipo_entrega="DELIVERY",total=Decimal("2025.50")))
                session.flush();session.add(Entrega(id=i,pedido_id=i,zona_id=1,destino="Ficticio",estado="PENDIENTE",costo_delivery=2000,ganancia_repartidor=1000,fecha_publicacion=datetime.now(UTC)))
            session.commit()
        barrera=Barrier(3,timeout=10)
        def operar(operacion):
            with Session(scoped) as session:
                barrera.wait()
                try:
                    if operacion==0:RepartidorService(session).terminar_jornada(session.get(Usuario,2))
                    else:EntregaService(session).aceptar(operacion,2)
                    return 200
                except HTTPException as exc:return exc.status_code
        with ThreadPoolExecutor(max_workers=3) as pool:resultados=list(pool.map(operar,(0,1,2)))
        assert resultados.count(200)==1 and resultados.count(409)==2
        with Session(scoped) as session:
            asignadas=session.scalars(select(Entrega).where(Entrega.repartidor_id==1)).all()
            assert len(asignadas)<=1
            assert session.get(Repartidor,1).disponibilidad==("OCUPADO" if asignadas else "NO_DISPONIBLE")
    finally:
        with engine.begin() as conn:conn.execute(text(f"DROP SCHEMA IF EXISTS {schema} CASCADE"))
        engine.dispose()


def test_valoraciones_comercio_compra_verificada_privacidad_y_promedio(db):
    from controllers.valoracion_comercio_controller import router
    db.add(Usuario(id=4,nombre="Usuario 4",email="v4@example.test",password_hash="ficticio"));db.flush()
    # Dos compras de un mismo comprador no deben inflar su peso en el promedio.
    for i,usuario_id,comercio_id,estado in [(1,2,1,"ENTREGADO"),(2,3,1,"ENTREGADO"),(3,3,1,"ENTREGADO"),
        (4,4,1,"ENTREGADO"),(5,1,1,"ENTREGADO"),(6,3,1,"CANCELADO"),(7,3,2,"ENTREGADO"),(8,3,1,"PENDIENTE")]:
        db.add(Pedido(id=i,usuario_id=usuario_id,comercio_id=comercio_id,estado=estado,total=100))
    db.commit()
    app=FastAPI();app.include_router(router);app.dependency_overrides[get_db]=lambda:db
    usuario=db.get(Usuario,2);app.dependency_overrides[get_current_user]=lambda:usuario
    def ruta(i):return f"/pedidos/{i}/valoracion-comercio"
    with TestClient(app) as client:
        url="/comercios/1/valoraciones"
        oculto={"promedio":None,"compras_valoradas":None}
        assert client.get(url).json()==oculto
        assert client.get(ruta(2)).status_code==404
        assert client.put(ruta(2),json={"puntuacion":5}).status_code==404
        assert client.delete(ruta(2)).status_code==404
        for puntuacion in (0,6,True,1.5,"5"):
            assert client.put(ruta(1),json={"puntuacion":puntuacion}).status_code==422
        assert client.get(ruta(1)).json()=={"puntuacion":None,"puede_valorar":True}
        r=client.put(ruta(1),json={"puntuacion":5});assert r.status_code==200 and r.headers["Cache-Control"]=="private, no-store"
        assert client.put(ruta(1),json={"puntuacion":5}).status_code==200
        assert len(db.scalars(select(ValoracionComercio)).all())==1
        assert client.get(url).json()==oculto
        usuario=db.get(Usuario,3)
        for i in (6,8):assert client.put(ruta(i),json={"puntuacion":4}).status_code==409
        for i,v in ((2,1),(3,3),(7,5)):assert client.put(ruta(i),json={"puntuacion":v}).status_code==200
        assert client.get(url).json()==oculto # dos compradores aunque tres valoraciones
        usuario=db.get(Usuario,1)
        assert client.get(ruta(5)).json()=={"puntuacion":None,"puede_valorar":False}
        assert client.put(ruta(5),json={"puntuacion":5}).status_code==409
        assert client.get(ruta(3)).status_code==404
        usuario=db.get(Usuario,4)
        assert client.put(ruta(4),json={"puntuacion":4}).status_code==200
        assert client.get(url).json()=={"promedio":3.7,"compras_valoradas":4}
        assert client.get("/comercios/2/valoraciones").json()==oculto
        assert client.put(ruta(4),json={"puntuacion":2}).status_code==200
        assert client.get(url).json()=={"promedio":3.0,"compras_valoradas":4}
        assert client.delete(ruta(4)).json()=={"puntuacion":None,"puede_valorar":True}
        assert client.delete(ruta(4)).status_code==200 and client.get(url).json()==oculto
        assert db.get(Producto,1).stock==5 and db.get(Pedido,4).estado=="ENTREGADO"


def test_venta_revierte_stock_si_falla_auditoria(db, monkeypatch):
    def fallar(*args):
        raise RuntimeError("fallo ficticio")
    monkeypatch.setattr("services.venta_presencial_service.registrar_accion_admin", fallar)
    with pytest.raises(RuntimeError):
        VentaPresencialService(db).crear(1,1,datos())
    assert db.get(Producto,1).stock==5
    assert db.scalars(select(VentaPresencial)).all()==[]
    assert db.scalars(select(AuditoriaAdmin)).all()==[]
