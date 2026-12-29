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
from models.auditoria_admin import AuditoriaAdmin
from models.consorcio import Consorcio
from models.pedido import Pedido
from models.pedido_item import PedidoItem
from models.producto import Producto
from models.producto_favorito import ProductoFavorito
from models.promocion_comunitaria import PromocionComunitaria
from models.canje_comunitario import CanjeComunitario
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
        ZonaComercialConsorcio, UsuarioComercio, Producto, ProductoFavorito, Pedido, PedidoItem, PromocionComunitaria, CanjeComunitario, AuditoriaAdmin,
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
        assert set(r.json()) == {"es_administrador", "zona", "zonas_disponibles", "comercios", "promociones"}
        assert set(r.json()["comercios"][0]) == {
            "id", "nombre", "categoria", "direccion", "zona_id", "estado", "disponibilidad_pedidos", "foto_perfil_version",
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
            Usuario, Zona, Comercio, Producto, Pedido, PedidoItem, AuditoriaAdmin,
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


def test_promocion_comunitaria_vigencia_zona_y_privacidad(db, monkeypatch):
    from datetime import UTC, date, datetime
    from schemas.promocion_comunitaria import PromocionCreate
    from services.promocion_comunitaria_service import PromocionComunitariaService

    instante = datetime(2026, 12, 24, 15, tzinfo=UTC)
    monkeypatch.setattr("services.promocion_comunitaria_service.ahora", lambda: instante)
    monkeypatch.setattr("services.comercio_comunitario_service.ahora", lambda: instante)
    promo = PromocionComunitariaService(db)
    directorio = ComercioComunitarioService(db)
    directorio.configurar(1, 1, 1)
    directorio.configurar(2, 3, 2)
    data = PromocionCreate(titulo="10% en pan", condiciones="Canje en el local, productos seleccionados.",
                           desde=date(2026, 12, 24), hasta=date(2026, 12, 26))
    assert promo.obtener(1, 4) is None
    promo.publicar(1, 4, data)
    promo.publicar(4, 5, data.model_copy(update={"titulo": "Oferta de otro barrio"}))
    assert [p.comercio_id for p in directorio.listar(1, 2).promociones] == [1]
    assert [p.comercio_id for p in directorio.listar(2, 3).promociones] == [4]
    assert set(directorio.listar(1, 2).promociones[0].model_dump()) == {
        "comercio_id", "titulo", "condiciones", "desde", "hasta",
        "minimo_pedidos", "version", "pedidos_entregados_propios",
    }
    assert promo.pausar(1, 4).publicada is False
    assert directorio.listar(1, 2).promociones == []
    promo.publicar(1, 4, data)
    assert len(directorio.listar(1, 2).promociones) == 1
    db.get(Comercio, 1).disponibilidad_pedidos = "PAUSADO"
    db.commit()
    assert len(directorio.listar(1, 2).promociones) == 1  # la oferta es presencial
    db.get(Comercio, 1).estado = "INACTIVO"
    db.commit()
    assert directorio.listar(1, 2).promociones == []
    db.get(Comercio, 1).estado = "ACTIVO"
    db.commit()
    instante = datetime(2026, 12, 27, 2, 59, tzinfo=UTC)
    assert len(directorio.listar(1, 2).promociones) == 1  # todavía 26/12 en Buenos Aires
    instante = datetime(2026, 12, 27, 3, tzinfo=UTC)
    assert directorio.listar(1, 2).promociones == []
    assert db.get(Producto, 1).precio == Decimal("125.50")
    assert db.get(Producto, 1).stock == 3


def test_promocion_comunitaria_api_permisos_y_validacion(db, monkeypatch):
    from datetime import UTC, datetime
    from controllers.promocion_comunitaria_controller import router as promo_router

    instante = datetime(2026, 12, 24, 15, tzinfo=UTC)
    monkeypatch.setattr("services.promocion_comunitaria_service.ahora", lambda: instante)
    monkeypatch.setattr("services.comercio_comunitario_service.ahora", lambda: instante)
    app = FastAPI()
    app.include_router(router)
    app.include_router(promo_router)
    app.dependency_overrides[get_db] = lambda: db
    usuario = db.get(Usuario, 4)
    app.dependency_overrides[get_current_user] = lambda: usuario
    url = "/comercios/1/promocion-comunitaria"
    data = {"titulo": "Beneficio del barrio", "condiciones": "Válido para compras presenciales.",
            "desde": "2026-12-25", "hasta": "2026-12-26"}
    with TestClient(app) as client:
        assert client.get(url).json() is None
        for cambio in [{"titulo": "  "}, {"condiciones": "x"}, {"hasta": "2026-12-23"},
                       {"hasta": "2027-12-24"}, {"comercio_id": 4}]:
            assert client.put(url, json={**data, **cambio}).status_code == 422
        assert client.put("/comercios/4/promocion-comunitaria", json=data).status_code == 403
        r = client.put(url, json=data)
        assert r.status_code == 200 and r.headers["Cache-Control"] == "private, no-store"
        usuario = db.get(Usuario, 1)
        assert client.put("/consorcios/1/comercios/zona", json={"zona_id": 1}).status_code == 200
        assert client.get("/consorcios/1/comercios").json()["promociones"] == []
        usuario = db.get(Usuario, 2)
        assert client.get(url).status_code == 403
        assert client.put(url, json=data).status_code == 403
        assert client.patch(url + "/pausar").status_code == 403
        instante = datetime(2026, 12, 25, 15, tzinfo=UTC)
        assert len(client.get("/consorcios/1/comercios").json()["promociones"]) == 1
        usuario = db.get(Usuario, 5)
        assert client.get("/consorcios/1/comercios").status_code == 403
        assert client.patch(url + "/pausar").status_code == 403
        usuario = db.get(Usuario, 4)
        db.get(Zona, 1).estado = "INACTIVA"
        db.commit()
        assert client.put(url, json=data).status_code == 409
        assert client.patch(url + "/pausar").status_code == 200


def test_fidelidad_canje_unico_privacidad_y_version(db, monkeypatch):
    from datetime import UTC, datetime
    from controllers.promocion_comunitaria_controller import router as promo_router
    from controllers.canje_comunitario_controller import router as canje_router

    instante = datetime(2026, 12, 24, 15, tzinfo=UTC)
    for modulo in ("promocion_comunitaria_service", "comercio_comunitario_service", "canje_comunitario_service"):
        monkeypatch.setattr(f"services.{modulo}.ahora", lambda: instante)
    directorio = ComercioComunitarioService(db)
    directorio.configurar(1, 1, 1)
    directorio.configurar(2, 3, 1)
    db.add(UsuarioConsorcio(usuario_id=2, consorcio_id=2, rol="MIEMBRO"))
    for usuario, comercio, estado in [(2, 1, "ENTREGADO"), (2, 1, "CANCELADO"), (2, 1, "PENDIENTE"),
                                     (1, 1, "ENTREGADO"), (2, 4, "ENTREGADO")]:
        db.add(Pedido(usuario_id=usuario, comercio_id=comercio, estado=estado, total=Decimal("125.50")))
    db.commit()
    app = FastAPI()
    for r in (router, promo_router, canje_router):
        app.include_router(r)
    app.dependency_overrides[get_db] = lambda: db
    usuario = db.get(Usuario, 4)
    app.dependency_overrides[get_current_user] = lambda: usuario
    promo_url = "/comercios/1/promocion-comunitaria"
    solicitud = "/consorcios/1/comercios/1/beneficio"
    validar = "/comercios/1/beneficio/validar"
    canjear = "/comercios/1/beneficio/canjear"
    datos = {"titulo":"Obsequio de fidelidad", "condiciones":"Beneficio presencial, un canje por publicación.",
             "desde":"2026-12-24", "hasta":"2026-12-28", "minimo_pedidos":2}
    with TestClient(app) as client:
        assert client.put(promo_url, json={**datos, "minimo_pedidos":21}).status_code == 422
        p = client.put(promo_url, json=datos).json()
        assert p["version"] == 1
        usuario = db.get(Usuario, 2)
        visible = client.get("/consorcios/1/comercios").json()["promociones"][0]
        assert visible["pedidos_entregados_propios"] == 1
        assert "usuario_id" not in visible and "codigo" not in visible
        assert client.post(solicitud, json={"version":1}).status_code == 403
        db.add(Pedido(usuario_id=2, comercio_id=1, estado="ENTREGADO", total=Decimal("125.50")))
        db.commit()
        r = client.post(solicitud, json={"version":1})
        assert r.status_code == 200 and r.headers["Cache-Control"] == "private, no-store"
        codigo = r.json()["codigo"]
        assert len(codigo) == 22 and not r.json()["canjeado"]
        assert client.post(solicitud, json={"version":1}).json()["codigo"] == codigo
        assert client.post("/consorcios/2/comercios/1/beneficio", json={"version":1}).json()["codigo"] == codigo
        assert client.post(canjear, json={"codigo":codigo}).status_code == 403
        usuario = db.get(Usuario, 1)
        assert client.get("/consorcios/1/comercios").json()["promociones"][0]["pedidos_entregados_propios"] == 1
        assert client.post(solicitud, json={"version":1}).status_code == 403
        usuario = db.get(Usuario, 5)
        assert client.post(validar, json={"codigo":codigo}).status_code == 403
        assert client.post("/comercios/4/beneficio/canjear", json={"codigo":codigo}).status_code == 409
        usuario = db.get(Usuario, 4)
        r = client.post(validar, json={"codigo":codigo})
        assert r.json() == {"titulo":"Obsequio de fidelidad", "canjeado":False}
        assert client.post(canjear, json={"codigo":codigo}).json()["canjeado"]
        assert client.post(canjear, json={"codigo":codigo}).status_code == 409
        assert client.post(validar, json={"codigo":codigo}).json()["canjeado"]
        assert client.put(promo_url, json=datos).json()["version"] == 1
        usuario = db.get(Usuario, 2)
        assert client.post(solicitud, json={"version":1}).json()["canjeado"]
        usuario = db.get(Usuario, 4)
        assert client.put(promo_url, json={**datos, "titulo":"Nuevo beneficio"}).json()["version"] == 2
        assert client.post(validar, json={"codigo":codigo}).status_code == 404
        usuario = db.get(Usuario, 2)
        assert client.post(solicitud, json={"version":1}).status_code == 409
        codigo2 = client.post(solicitud, json={"version":2}).json()["codigo"]
        assert codigo2 != codigo
        usuario = db.get(Usuario, 4)
        assert client.patch(promo_url+"/pausar").status_code == 200
        assert client.post(canjear, json={"codigo":codigo2}).status_code == 409
        assert client.put(promo_url, json={**datos, "titulo":"Nuevo beneficio"}).json()["version"] == 2
        instante = datetime(2026, 12, 29, 3, tzinfo=UTC)
        assert client.post(canjear, json={"codigo":codigo2}).status_code == 409
    assert len(db.scalars(select(CanjeComunitario)).all()) == 2
    assert db.get(Producto, 1).stock == 3
    assert db.get(Producto, 1).precio == Decimal("125.50")


def test_doble_canje_simultaneo_postgresql():
    import os
    from concurrent.futures import ThreadPoolExecutor
    from threading import Barrier
    from uuid import uuid4
    from sqlalchemy import text
    from services.canje_comunitario_service import CanjeComunitarioService
    from services.venta_presencial_service import ahora, fecha_local

    url = os.getenv("TEST_DATABASE_URL")
    if not url:
        pytest.skip("PostgreSQL de integración no configurado")
    engine = create_engine(url)
    if engine.dialect.name != "postgresql" or engine.url.database != "miniloop_test":
        engine.dispose()
        pytest.fail("Se requiere PostgreSQL miniloop_test")
    schema = "canje_" + uuid4().hex
    scoped = engine.execution_options(schema_translate_map={None: schema})
    codigo = "codigo_ficticio_prueba"
    try:
        with engine.begin() as c:
            c.execute(text(f"CREATE SCHEMA {schema}"))
        Base.metadata.create_all(scoped, tables=[m.__table__ for m in (
            Usuario, Zona, Comercio, UsuarioComercio, PromocionComunitaria, CanjeComunitario,
        )])
        with Session(scoped) as session:
            session.add_all([Usuario(id=i, nombre=f"Usuario {i}", email=f"canje{i}@example.test",
                                    password_hash="ficticio") for i in (1,2)])
            session.add(Zona(id=1, nombre="Zona"))
            session.flush()
            session.add(Comercio(id=1, nombre="Comercio", categoria="Almacén", direccion="Ficticia", zona_id=1))
            session.flush()
            session.add(UsuarioComercio(usuario_id=1, comercio_id=1, rol="PROPIETARIO"))
            session.add(PromocionComunitaria(comercio_id=1, titulo="Obsequio prueba",
                condiciones="Condiciones ficticias", desde=fecha_local(ahora()), hasta=fecha_local(ahora()),
                publicada=True, minimo_pedidos=1, version=1, actualizado_en=ahora()))
            session.add(CanjeComunitario(comercio_id=1, usuario_id=2, version=1, codigo=codigo, creado_en=ahora()))
            session.commit()
        inicio = Barrier(2, timeout=10)
        def canjear(_):
            with Session(scoped) as session:
                inicio.wait()
                try:
                    CanjeComunitarioService(session).validar(1, 1, codigo, True)
                    return 200
                except HTTPException as exc:
                    return exc.status_code
        with ThreadPoolExecutor(max_workers=2) as pool:
            assert sorted(pool.map(canjear, (1,2))) == [200,409]
        with Session(scoped) as session:
            assert session.scalar(select(CanjeComunitario)).canjeado_en is not None
    finally:
        with engine.begin() as c:
            c.execute(text(f"DROP SCHEMA IF EXISTS {schema} CASCADE"))
        engine.dispose()


def test_catalogo_cliente_busca_productos_y_respeta_zona(db):
    from controllers.catalogo_cliente_controller import router as catalogo_router
    directorio = ComercioComunitarioService(db)
    directorio.configurar(1, 1, 1)
    directorio.configurar(2, 3, 2)
    db.add_all([
        Producto(id=2, comercio_id=1, nombre="Pan integral", precio=Decimal("100"), stock=2, categoria_producto="Panificados", presentacion="500 g", descripcion="Con semillas"),
        Producto(id=3, comercio_id=4, nombre="Pan de campo", precio=Decimal("80"), stock=3),
        Producto(id=4, comercio_id=1, nombre="Pan agotado", precio=Decimal("1"), stock=0),
        Producto(id=5, comercio_id=1, nombre="Pan inactivo", precio=Decimal("1"), stock=2, estado="INACTIVO"),
        Producto(id=6, comercio_id=2, nombre="Pan pausado", precio=Decimal("1"), stock=2),
        Producto(id=7, comercio_id=3, nombre="Pan comercio inactivo", precio=Decimal("1"), stock=2),
        Producto(id=8, comercio_id=5, nombre="Pan zona inactiva", precio=Decimal("1"), stock=2),
    ])
    db.commit()
    app = FastAPI()
    app.include_router(catalogo_router)
    app.dependency_overrides[get_db] = lambda: db
    usuario = db.get(Usuario, 2)
    app.dependency_overrides[get_current_user] = lambda: usuario
    with TestClient(app) as client:
        r = client.get("/catalogo/productos?texto=PAN&orden=precio_asc")
        assert r.status_code == 200 and r.headers["Cache-Control"] == "private, no-store"
        assert [p["producto_id"] for p in r.json()["productos"]] == [3,2]
        assert set(r.json()["productos"][0]) == {"producto_id","nombre","precio","comercio_id","comercio","categoria","zona","categoria_producto","presentacion","descripcion","foto_version","comercio_foto_version","favorito","disponible"}
        r = client.get("/consorcios/1/catalogo/productos?texto=pan")
        assert [p["producto_id"] for p in r.json()["productos"]] == [2]
        assert "Panificados" in r.json()["categorias"]
        assert client.get("/consorcios/1/catalogo/productos?texto=semillas&categoria=Panificados").json()["productos"][0]["presentacion"] == "500 g"
        assert client.get("/consorcios/1/catalogo/productos?categoria=Bebidas").json()["productos"] == []
        assert client.get("/consorcios/2/catalogo/productos").status_code == 403
        assert client.get("/catalogo/productos?texto=%25").json()["productos"] == []
        assert client.get("/catalogo/productos?texto=pan&zona_id=2").json()["productos"][0]["producto_id"] == 3
        assert client.get("/catalogo/productos?orden=otro").status_code == 422
        assert client.get("/catalogo/productos?pagina=0").status_code == 422
        for i in range(25):
            db.add(Producto(comercio_id=1,nombre=f"Queso {i:02}",precio=5,stock=1))
        db.commit()
        r=client.get("/consorcios/1/catalogo/productos?texto=queso").json()
        assert len(r["productos"])==24 and r["hay_mas"]
        r=client.get("/consorcios/1/catalogo/productos?texto=queso&pagina=2").json()
        assert len(r["productos"])==1 and not r["hay_mas"]


def test_favoritos_privados_idempotentes_y_respetan_zona(db):
    from controllers.catalogo_cliente_controller import router as catalogo_router
    directorio=ComercioComunitarioService(db)
    directorio.configurar(1,1,1)
    directorio.configurar(2,3,2)
    db.add(Producto(id=2,comercio_id=4,nombre="Otro barrio",precio=100,stock=1))
    db.commit()
    app=FastAPI();app.include_router(catalogo_router)
    app.dependency_overrides[get_db]=lambda:db
    usuario=db.get(Usuario,2)
    app.dependency_overrides[get_current_user]=lambda:usuario
    with TestClient(app) as client:
        for i in (1,1,2):
            r=client.put(f"/catalogo/favoritos/{i}")
            assert r.status_code==200 and r.json()=={"favorito":True}
        assert len(db.scalars(select(ProductoFavorito)).all())==2
        assert client.put("/catalogo/favoritos/999").status_code==404
        r=client.get("/catalogo/productos?favoritos=true").json()
        assert {p["producto_id"] for p in r["productos"]}=={1,2}
        assert all(p["favorito"] and p["disponible"] for p in r["productos"])
        assert [p["producto_id"] for p in client.get("/consorcios/1/catalogo/productos?favoritos=true").json()["productos"]]==[1]
        assert client.get("/consorcios/2/catalogo/productos?favoritos=true").status_code==403
        # Favoritos activos permanecen visibles si se agotan, sin divulgar cantidad.
        p=db.get(Producto,1);p.stock=0;db.commit()
        r=client.get("/catalogo/productos?favoritos=true").json()["productos"]
        agotado=next(p for p in r if p["producto_id"]==1)
        assert agotado["favorito"] and not agotado["disponible"] and "stock" not in agotado
        assert 1 not in [p["producto_id"] for p in client.get("/catalogo/productos").json()["productos"]]
        # Otra cuenta no ve ni elimina la selección privada.
        usuario=db.get(Usuario,3)
        assert client.get("/catalogo/productos?favoritos=true").json()["productos"]==[]
        assert client.delete("/catalogo/favoritos/1").status_code==200
        assert len(db.scalars(select(ProductoFavorito)).all())==2
        usuario=db.get(Usuario,2)
        p=db.get(Producto,1);p.estado="INACTIVO";db.commit()
        assert client.delete("/catalogo/favoritos/inactivos").json()=={"eliminados":1}
        for _ in range(2):assert client.delete("/catalogo/favoritos/2").json()=={"favorito":False}
        assert db.scalars(select(ProductoFavorito)).all()==[]
        assert db.get(Producto,1).stock==0 and db.get(Producto,2).stock==1


def test_favoritos_limite_por_cuenta_y_repeticion_idempotente(db):
    from services.catalogo_cliente_service import CatalogoClienteService
    service=CatalogoClienteService(db)
    for i in range(2,202):
        db.add(Producto(id=i,comercio_id=1,nombre=f"Producto {i}",precio=1,stock=1))
    db.flush()
    db.add_all([ProductoFavorito(usuario_id=2,producto_id=i) for i in range(1,201)])
    db.commit()
    assert service.cambiar_favorito(2,1,True)=={"favorito":True}
    with pytest.raises(HTTPException) as exc:service.cambiar_favorito(2,201,True)
    assert exc.value.status_code==409
    assert service.cambiar_favorito(3,201,True)=={"favorito":True}
    service.cambiar_favorito(2,1,False)
    assert service.cambiar_favorito(2,201,True)=={"favorito":True}


def test_directorio_general_solo_publica_comercios_activos_en_zonas_activas(db):
    from services.comercio_service import ComercioService
    servicio = ComercioService(db)
    assert [c.id for c in servicio.listar()] == [1, 2, 4]
    assert servicio.listar()[1].disponibilidad_pedidos == "PAUSADO"
    # Una tienda histórica sin zona conserva su acceso de gestión.
    db.add(UsuarioComercio(usuario_id=4, comercio_id=6, rol="PROPIETARIO"))
    db.add(UsuarioComercio(usuario_id=4, comercio_id=4, rol="COLABORADOR"))
    db.commit()
    assert {c.id for c in servicio.listar_del_usuario(db.get(Usuario,4))} == {1, 6}
    with pytest.raises(HTTPException) as error:
        servicio.actualizar_disponibilidad_pedidos(4, 4, "PAUSADO")
    assert error.value.status_code == 403
    assert servicio.actualizar_disponibilidad_pedidos(1, 4, "PAUSADO").disponibilidad_pedidos == "PAUSADO"


@pytest.mark.parametrize("campo,valor", [
    ("nombre", "   "), ("categoria", "x"*81), ("direccion", "x"*201), ("zona_id", 0),
])
def test_crear_comercio_valida_datos(campo, valor):
    from pydantic import ValidationError
    from schemas.comercio import ComercioCreate
    datos = dict(nombre="  Almacén  ", categoria="Alimentos", direccion="Ficticia", zona_id=1)
    assert ComercioCreate(**datos).nombre == "Almacén"
    datos[campo] = valor
    with pytest.raises(ValidationError):
        ComercioCreate(**datos)


def test_precio_guardado_se_ve_en_catalogo_y_ficha(db):
    from controllers.producto_controller import router as productos_router
    from controllers.catalogo_cliente_controller import router as catalogo_router
    app=FastAPI();app.include_router(productos_router);app.include_router(catalogo_router)
    app.dependency_overrides[get_db]=lambda:db
    usuario=db.get(Usuario,4)
    app.dependency_overrides[get_current_user]=lambda:usuario
    with TestClient(app) as client:
        r=client.post("/comercios/1/productos",json={"nombre":"Bebida prueba","precio":"2500.00","stock":3})
        assert r.status_code==201
        assert Decimal(r.json()["precio"])==Decimal("2500.00")
        pid=r.json()["id"]
        r=client.put(f"/comercios/1/productos/{pid}",json={"nombre":"Bebida prueba","precio":"3500.50","stock":3,"stock_esperado":3})
        assert r.status_code==200 and Decimal(r.json()["precio"])==Decimal("3500.50")
        usuario=db.get(Usuario,2)
        r=client.get("/catalogo/productos?texto=Bebida%20prueba")
        assert r.headers["Cache-Control"]=="private, no-store"
        assert Decimal(r.json()["productos"][0]["precio"])==Decimal("3500.50")
        r=client.get("/comercios/1/productos")
        assert r.headers["Cache-Control"]=="no-store"
        assert Decimal(next(p for p in r.json() if p["id"]==pid)["precio"])==Decimal("3500.50")
        assert client.put(f"/comercios/1/productos/{pid}",json={"nombre":"Bebida prueba","precio":"1.00","stock":3,"stock_esperado":3}).status_code==403


def test_foto_perfil_comercio_publica_y_autorizada(db):
    from io import BytesIO
    from PIL import Image
    from controllers.comercio_controller import router as comercio_router
    from controllers.catalogo_cliente_controller import router as catalogo_router
    from services.foto_producto_service import MAX_BYTES
    app=FastAPI();app.include_router(comercio_router);app.include_router(catalogo_router)
    app.dependency_overrides[get_db]=lambda:db
    usuario=db.get(Usuario,4)
    app.dependency_overrides[get_current_user]=lambda:usuario
    url="/comercios/1/foto-perfil"
    def imagen(color):
        f=BytesIO();im=Image.new("RGB",(900,450),color)
        exif=im.getexif();exif[270]="metadato ficticio"
        im.save(f,"JPEG",exif=exif)
        return {"archivo":("foto.jpg",f.getvalue(),"image/jpeg")}
    with TestClient(app) as client:
        assert client.get(url).status_code==404
        assert client.put(url,files={"archivo":("x.svg",b"<svg/>","image/svg+xml")}).status_code==422
        assert client.put(url,files={"archivo":("x.jpg",b"x"*(MAX_BYTES+1),"image/jpeg")}).status_code==413
        r=client.put(url,files=imagen("blue"))
        assert r.status_code==200
        version=r.json()["foto_perfil_version"];assert len(version)==64
        assert "foto_perfil" not in r.json()
        assert client.put(url,files=imagen("blue")).status_code==200
        r=client.get(url)
        assert r.status_code==200 and r.headers["content-type"]=="image/webp"
        with Image.open(BytesIO(r.content)) as im:
            assert im.size==(720,360) and not im.getexif()
        assert client.get("/comercios").json()[0]["foto_perfil_version"]==version
        assert client.get("/catalogo/productos").json()["productos"][0]["comercio_foto_version"]==version
        usuario=db.get(Usuario,5)
        assert client.put(url,files=imagen("red")).status_code==403
        assert client.delete(url).status_code==403
        assert client.get("/comercios/4/foto-perfil").status_code==404
        usuario=db.get(Usuario,4)
        r=client.put(url,files=imagen("red"))
        assert r.json()["foto_perfil_version"]!=version
        assert client.delete(url).json()["foto_perfil_version"] is None
        assert client.delete(url).status_code==200
        assert client.get(url).status_code==404
    eventos = db.scalars(select(AuditoriaAdmin).order_by(AuditoriaAdmin.id)).all()
    assert [(e.accion, e.actor_id, e.objeto_id) for e in eventos] == [
        ("COMERCIO_FOTO_MODIFICADA", 4, 1), ("COMERCIO_FOTO_MODIFICADA", 4, 1),
        ("COMERCIO_FOTO_ELIMINADA", 4, 1)]


def test_auditoria_de_zona_identifica_cambios_reales(db, monkeypatch):
    import services.comercio_comunitario_service as servicio

    service = ComercioComunitarioService(db)
    service.configurar(1, 1, 1)
    service.configurar(1, 1, 1)  # Repetición: no registra un cambio ficticio.
    service.configurar(1, 1, 2)
    service.configurar(1, 1, None)
    service.configurar(1, 1, None)
    eventos = db.scalars(select(AuditoriaAdmin).order_by(AuditoriaAdmin.id)).all()
    assert [(e.accion, e.objeto_id) for e in eventos] == [
        ("CONSORCIO_ZONA_VINCULADA", 1),
        ("CONSORCIO_ZONA_DESVINCULADA", 1),
        ("CONSORCIO_ZONA_VINCULADA", 2),
        ("CONSORCIO_ZONA_DESVINCULADA", 2),
    ]
    assert all(e.actor_id == 1 and e.consorcio_id == 1 for e in eventos)
    original = servicio.registrar_accion_consorcio

    def fallar(*args):
        original(*args)
        db.flush()
        raise RuntimeError("Fallo simulado de auditoría")

    monkeypatch.setattr(servicio, "registrar_accion_consorcio", fallar)
    with pytest.raises(RuntimeError):
        service.configurar(1, 1, 1)
    assert db.get(ZonaComercialConsorcio, 1) is None
    assert len(db.scalars(select(AuditoriaAdmin)).all()) == 4
