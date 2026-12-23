from decimal import Decimal
from unittest.mock import patch

import pytest
from fastapi import FastAPI, HTTPException
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, select
from sqlalchemy.orm import Session
from sqlalchemy.pool import StaticPool

from controllers.comercio_comunitario_controller import router
from database import Base, get_db
from dependencies.auth_dependency import get_current_user
from models.comercio import Comercio
from models.consorcio import Consorcio
from models.pedido import Pedido
from models.pedido_item import PedidoItem
from models.producto import Producto
from models.unidad import Unidad
from models.usuario import Usuario
from models.usuario_comercio import UsuarioComercio
from models.usuario_consorcio import UsuarioConsorcio
from models.zona import Zona
from models.zona_comercial_consorcio import ZonaComercialConsorcio
from schemas.pedido import PedidoCreate
from services.comercio_comunitario_service import ComercioComunitarioService
from services.pedido_service import PedidoService


@pytest.fixture
def db():
    engine = create_engine("sqlite:///:memory:", poolclass=StaticPool,
                           connect_args={"check_same_thread": False})
    Base.metadata.create_all(engine, tables=[m.__table__ for m in (
        Usuario, Consorcio, Unidad, UsuarioConsorcio, Zona, Comercio,
        ZonaComercialConsorcio, UsuarioComercio, Producto, Pedido, PedidoItem,
    )])
    try:
        with Session(engine) as session, patch("services.comercio_comunitario_service.SuscripcionService"):
            session.add_all([Usuario(id=i, nombre=f"Persona {i}", email=f"u{i}@example.com",
                                      password_hash="ficticio") for i in range(1, 6)])
            session.add_all([Consorcio(id=i, nombre=f"Edificio {i}", direccion="Ficticia") for i in (1, 2)])
            session.add_all([UsuarioConsorcio(usuario_id=1, consorcio_id=1, rol="ADMINISTRADOR"),
                             UsuarioConsorcio(usuario_id=2, consorcio_id=1, rol="MIEMBRO"),
                             UsuarioConsorcio(usuario_id=3, consorcio_id=2, rol="ADMINISTRADOR")])
            session.add_all([Zona(id=1, nombre="Barrio A"), Zona(id=2, nombre="Barrio B"),
                             Zona(id=3, nombre="Barrio C", estado="INACTIVA")])
            for i, zona, estado, disponibilidad in [
                (1, 1, "ACTIVO", "RECIBIENDO_PEDIDOS"), (2, 1, "ACTIVO", "PAUSADO"),
                (3, 1, "INACTIVO", "RECIBIENDO_PEDIDOS"), (4, 2, "ACTIVO", "RECIBIENDO_PEDIDOS"),
                (5, 3, "ACTIVO", "RECIBIENDO_PEDIDOS"), (6, None, "ACTIVO", "RECIBIENDO_PEDIDOS"),
            ]:
                session.add(Comercio(id=i, nombre=f"Local {i}", categoria="Almacén",
                                    direccion="Dirección comercial", zona_id=zona,
                                    estado=estado, disponibilidad_pedidos=disponibilidad))
            session.add_all([UsuarioComercio(usuario_id=4, comercio_id=1, rol="PROPIETARIO"),
                             UsuarioComercio(usuario_id=5, comercio_id=4, rol="PROPIETARIO")])
            session.add(Producto(id=1, comercio_id=1, nombre="Producto", precio=Decimal("125.50"), stock=3))
            session.commit()
            yield session
    finally:
        engine.dispose()


def test_zona_opcional_y_configuracion_independiente(db):
    service = ComercioComunitarioService(db)
    inicial = service.listar(1, 1)
    assert inicial.zona is None and inicial.comercios == []
    assert [z.id for z in inicial.zonas_disponibles] == [1, 2]
    admin = service.configurar(1, 1, 1)
    assert [c.id for c in admin.comercios] == [1, 2]
    assert admin.comercios[1].disponibilidad_pedidos == "PAUSADO"
    service.configurar(2, 3, 2)
    assert [c.id for c in service.listar(2, 3).comercios] == [4]
    miembro = service.listar(1, 2)
    assert [c.id for c in miembro.comercios] == [1, 2]
    assert miembro.zonas_disponibles == []
    assert not miembro.es_administrador


def test_solo_administrador_y_miembros_autorizados(db):
    service = ComercioComunitarioService(db)
    for usuario in (3, 4, 5):
        with pytest.raises(HTTPException) as exc:
            service.listar(1, usuario)
        assert exc.value.status_code == 403
    with pytest.raises(HTTPException) as exc:
        service.configurar(1, 2, 1)
    assert exc.value.status_code == 403
    assert db.scalars(select(ZonaComercialConsorcio)).all() == []


def test_actualizar_desactivar_y_zona_inactiva(db):
    service = ComercioComunitarioService(db)
    service.configurar(1, 1, 1)
    for invalid in (3, 999):
        with pytest.raises(HTTPException) as exc:
            service.configurar(1, 1, invalid)
        assert exc.value.status_code == 422
        assert service.listar(1, 2).zona.id == 1
    assert [c.id for c in service.configurar(1, 1, 2).comercios] == [4]
    db.get(Zona, 2).estado = "INACTIVA"
    db.commit()
    assert service.listar(1, 2).comercios == []
    assert service.configurar(1, 1, None).zona is None
    assert service.configurar(1, 1, None).zona is None


def test_suscripcion_y_consorcio_inactivo(db):
    service = ComercioComunitarioService(db)
    with patch("services.comercio_comunitario_service.SuscripcionService") as mock:
        mock.return_value.validar_acceso.side_effect = HTTPException(402, "Sin suscripción")
        with pytest.raises(HTTPException) as exc:
            service.listar(1, 2)
        assert exc.value.status_code == 402
        with pytest.raises(HTTPException):
            service.configurar(1, 1, 1)
    db.get(Consorcio, 1).estado = "INACTIVO"
    db.commit()
    with pytest.raises(HTTPException) as exc:
        service.listar(1, 1)
    assert exc.value.status_code == 404


def test_api_privada_no_comparte_datos_de_vecinos(db):
    app = FastAPI()
    app.include_router(router)
    app.dependency_overrides[get_db] = lambda: db
    usuario = db.get(Usuario, 1)
    app.dependency_overrides[get_current_user] = lambda: usuario
    with TestClient(app) as client:
        r = client.put("/consorcios/1/comercios/zona", json={"zona_id": 1})
        assert r.status_code == 200
        assert r.headers["Cache-Control"] == "private, no-store"
        usuario = db.get(Usuario, 2)
        r = client.get("/consorcios/1/comercios")
        assert r.status_code == 200
        assert r.headers["Cache-Control"] == "private, no-store"
        assert set(r.json()) == {"es_administrador", "zona", "zonas_disponibles", "comercios"}
        assert set(r.json()["comercios"][0]) == {
            "id", "nombre", "categoria", "direccion", "zona_id", "estado", "disponibilidad_pedidos",
        }
        assert client.put("/consorcios/1/comercios/zona", json={"zona_id": 2}).status_code == 403
        assert client.get("/consorcios/2/comercios").status_code == 403


def test_vecino_compra_y_comerciante_recibe_pedido_sin_datos_del_consorcio(db):
    directorio = ComercioComunitarioService(db)
    directorio.configurar(1, 1, 1)
    comercio = directorio.listar(1, 2).comercios[0]
    pedidos = PedidoService(db)
    pedido = pedidos.crear(2, comercio.id, PedidoCreate(items=[{"producto_id": 1, "cantidad": 2}]))
    assert pedido.total == Decimal("251.00")
    assert pedido.estado == "PENDIENTE"
    assert db.get(Producto, 1).stock == 1
    assert [p.id for p in pedidos.listar_del_comercio(1, 4)] == [pedido.id]
    assert not hasattr(pedido, "consorcio_id")
    with pytest.raises(HTTPException) as exc:
        pedidos.listar_del_comercio(1, 5)
    assert exc.value.status_code == 403
    with pytest.raises(HTTPException):
        pedidos.crear(2, comercio.id, PedidoCreate(items=[{"producto_id": 1, "cantidad": 2}]))
    assert db.get(Producto, 1).stock == 1
    assert len(db.scalars(select(Pedido)).all()) == 1
    with pytest.raises(HTTPException):
        pedidos.crear(2, 2, PedidoCreate(items=[{"producto_id": 1, "cantidad": 1}]))


def test_pedido_items_repetidos_no_pueden_superar_stock(db):
    service = PedidoService(db)
    with pytest.raises(HTTPException):
        service.crear(2, 1, PedidoCreate(items=[
            {"producto_id": 1, "cantidad": 2}, {"producto_id": 1, "cantidad": 2},
        ]))
    assert db.get(Producto, 1).stock == 3
    assert db.scalars(select(Pedido)).all() == []


def test_dos_clientes_ultimo_producto_postgresql():
    import os
    from concurrent.futures import ThreadPoolExecutor
    from threading import Barrier
    from uuid import uuid4
    from sqlalchemy import text

    url = os.getenv("TEST_DATABASE_URL")
    if not url:
        pytest.skip("PostgreSQL de integración no configurado")
    engine = create_engine(url)
    if engine.dialect.name != "postgresql" or engine.url.database != "miniloop_test":
        engine.dispose()
        pytest.fail("Se requiere PostgreSQL miniloop_test")
    schema = "stock_" + uuid4().hex
    scoped = engine.execution_options(schema_translate_map={None: schema})
    try:
        with engine.begin() as conn:
            conn.execute(text(f"CREATE SCHEMA {schema}"))
        Base.metadata.create_all(scoped, tables=[m.__table__ for m in (
            Usuario, Zona, Comercio, Producto, Pedido, PedidoItem,
        )])
        with Session(scoped) as session:
            session.add_all([Usuario(id=i, nombre=f"Cliente {i}", email=f"p{i}@example.com",
                                      password_hash="ficticio") for i in (1, 2)])
            session.add(Zona(id=1, nombre="Zona prueba"))
            session.flush()
            session.add(Comercio(id=1, nombre="Comercio de prueba", categoria="Almacén",
                                direccion="Ficticia", zona_id=1))
            session.flush()
            session.add(Producto(id=1, comercio_id=1, nombre="Último producto", stock=1, precio=Decimal("100")))
            session.commit()
        inicio = Barrier(2, timeout=10)
        def comprar(usuario):
            with Session(scoped) as session:
                inicio.wait()
                try:
                    PedidoService(session).crear(usuario, 1, PedidoCreate(items=[{"producto_id":1,"cantidad":1}]))
                    return 201
                except HTTPException as exc:
                    return exc.status_code
        with ThreadPoolExecutor(max_workers=2) as pool:
            assert sorted(pool.map(comprar, (1, 2))) == [201, 400]
        with Session(scoped) as session:
            assert session.get(Producto, 1).stock == 0
            assert len(session.scalars(select(Pedido)).all()) == 1
    finally:
        with engine.begin() as conn:
            conn.execute(text(f"DROP SCHEMA IF EXISTS {schema} CASCADE"))
        engine.dispose()
