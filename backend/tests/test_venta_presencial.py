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
from models.usuario import Usuario
from models.zona import Zona
from models.comercio import Comercio
from models.producto import Producto
from models.usuario_comercio import UsuarioComercio
from models.venta_presencial import VentaPresencial, VentaPresencialItem
from models.pedido import Pedido
from models.pedido_item import PedidoItem
from models.entrega import Entrega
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
        Pedido, PedidoItem, Entrega, Repartidor)])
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


def test_rechazar_precio_stock_y_producto_ajeno_sin_modificar(db):
    s=VentaPresencialService(db)
    for d in (datos(precio="20"),datos(cantidad=6),datos(id=2)):
        with pytest.raises(HTTPException) as e:
            s.crear(1,1,d)
        assert e.value.status_code==409
    assert db.get(Producto,1).stock==5
    assert db.get(Producto,2).stock==5
    assert db.scalars(select(VentaPresencial)).all()==[]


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
            Usuario,Zona,Comercio,UsuarioComercio,Producto,Pedido,PedidoItem,VentaPresencial,VentaPresencialItem)])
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
