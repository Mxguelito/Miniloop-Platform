"""Personal purchase badges come only from the authenticated account's delivered orders."""
import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import Session
from sqlalchemy.pool import StaticPool

from main import app as _app
from controllers.pedido_controller import router
from database import Base, get_db
from dependencies.auth_dependency import get_current_user
from models.comercio import Comercio
from models.pedido import Pedido
from models.usuario import Usuario


@pytest.fixture
def db():
    engine = create_engine("sqlite://", poolclass=StaticPool,
                           connect_args={"check_same_thread": False})
    Base.metadata.create_all(engine)
    with Session(engine) as s:
        s.add_all([Usuario(id=i, nombre="Privado", email=f"logros{i}@example.test",
                           password_hash="SECRETO", rol_global="USUARIO", estado="ACTIVO")
                   for i in range(1, 4)])
        s.add_all([Comercio(id=i, nombre=f"Comercio {i}", categoria="Prueba",
                            direccion="PRIVADO") for i in range(1, 4)])
        for i, usuario, comercio, estado, tipo in [
            (1, 1, 1, "ENTREGADO", "RETIRO"),
            (2, 1, 1, "ENTREGADO", "DELIVERY"),
            (3, 1, 2, "ENTREGADO", "DELIVERY"),
            (4, 1, 3, "CANCELADO", "RETIRO"),
            (5, 1, 3, "LISTO", "DELIVERY"),
            (6, 2, 3, "ENTREGADO", "RETIRO"),
        ]:
            s.add(Pedido(id=i, usuario_id=usuario, comercio_id=comercio,
                         estado=estado, tipo_entrega=tipo, total=10))
        s.commit()
        yield s
    engine.dispose()


def test_logros_privados_y_estados(db):
    app = FastAPI()
    app.include_router(router)
    app.dependency_overrides[get_db] = lambda: db
    with TestClient(app) as client:
        assert client.get("/pedidos/mios/logros").status_code in (401, 403)
        actor = [1]
        app.dependency_overrides[get_current_user] = lambda: db.get(Usuario, actor[0])
        response = client.get("/pedidos/mios/logros")
        assert response.status_code == 200
        assert response.headers["Cache-Control"] == "private, no-store"
        assert response.json() == {"compras_entregadas": 3, "comercios_distintos": 2,
                                   "retiros": 1, "delivery": 2}
        actor[0] = 2
        assert client.get("/pedidos/mios/logros?usuario_id=1").json() == {
            "compras_entregadas": 1, "comercios_distintos": 1, "retiros": 1, "delivery": 0}
        actor[0] = 3
        assert client.get("/pedidos/mios/logros").json() == {
            "compras_entregadas": 0, "comercios_distintos": 0, "retiros": 0, "delivery": 0}
        db.get(Pedido, 3).estado = "CANCELADO"
        db.commit()
        actor[0] = 1
        assert client.get("/pedidos/mios/logros").json() == {
            "compras_entregadas": 2, "comercios_distintos": 1, "retiros": 1, "delivery": 1}
