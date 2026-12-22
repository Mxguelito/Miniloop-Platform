from datetime import datetime, date
from unittest.mock import patch

import pytest
from fastapi import FastAPI, HTTPException
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import Session
from sqlalchemy.pool import StaticPool

import models.pedido
import models.pedido_item
from models.consorcio import Consorcio
from models.expensa import Expensa
from models.liquidacion import Liquidacion
from models.unidad import Unidad
from models.usuario import Usuario
from models.usuario_consorcio import UsuarioConsorcio
from repositories.consorcio_repository import ConsorcioRepository
from services.reconocimiento_service import ReconocimientoService
from controllers.liquidacion_controller import router
from database import get_db
from dependencies.auth_dependency import get_current_user


@pytest.fixture
def db():
    engine = create_engine(
        "sqlite:///:memory:", poolclass=StaticPool,
        connect_args={"check_same_thread": False},
    )
    tables = [
        model.__table__ for model in (
            Consorcio, Usuario, Unidad, UsuarioConsorcio, Liquidacion, Expensa,
        )
    ]
    Consorcio.metadata.create_all(engine, tables=tables)
    try:
        with Session(engine) as session, patch(
            "services.reconocimiento_service.SuscripcionService"
        ), patch("services.reconocimiento_service.datetime") as clock:
            clock.now.return_value = datetime(2026, 3, 20)
            session.add_all([
                Consorcio(id=i, nombre=f"Edificio {i}", direccion="Prueba")
                for i in (1, 2)
            ])
            session.add_all([
                Usuario(id=i, nombre=f"Vecino {i}", email=f"vecino{i}@example.com",
                        password_hash="ficticio")
                for i in range(1, 6)
            ])
            session.add_all([
                Unidad(id=i, consorcio_id=1 if i < 4 else 2, identificador=str(i))
                for i in (1, 2, 3, 4)
            ])
            session.add_all([
                UsuarioConsorcio(usuario_id=1, consorcio_id=1, unidad_id=1, rol="PROPIETARIO"),
                UsuarioConsorcio(usuario_id=2, consorcio_id=1, unidad_id=2,
                                rol="PROPIETARIO", ranking_voluntario=True),
                UsuarioConsorcio(usuario_id=3, consorcio_id=1, unidad_id=3,
                                rol="PROPIETARIO", ranking_voluntario=True),
                UsuarioConsorcio(usuario_id=4, consorcio_id=2, unidad_id=4,
                                rol="PROPIETARIO", ranking_voluntario=True),
                UsuarioConsorcio(usuario_id=5, consorcio_id=1, rol="ADMINISTRADOR"),
            ])
            session.add_all([
                Expensa(unidad_id=i, mes=3, anio=2026, monto=100, estado="PAGADA",
                        fecha_pago=date(2026, 3, dia))
                for i, dia in ((1, 2), (2, 3), (3, 5), (4, 1))
            ])
            session.commit()
            yield session
    finally:
        engine.dispose()


def test_ranking_solo_publica_nombres_autorizados_del_consorcio(db):
    service = ReconocimientoService(db)
    ranking = service.ranking(1, 1)
    assert ranking == {
        "participa": False, "mes": 3, "anio": 2026,
        "destacados": [{"nombre": "Vecino 2", "puesto": 2},
                       {"nombre": "Vecino 3", "puesto": 3}],
    }
    # El logro personal no requiere publicar el nombre.
    assert service.obtener(1, 1)["puesto_pago"] == 1
    assert service.ranking(2, 4)["destacados"] == [{"nombre": "Vecino 4", "puesto": 1}]


def test_participacion_se_puede_revocar_y_se_reinicia_al_cambiar_unidad(db):
    service = ReconocimientoService(db)
    assert service.participar(1, 1, True) == {"participa": True}
    assert service.ranking(1, 2)["destacados"][0] == {"nombre": "Vecino 1", "puesto": 1}
    assert service.participar(1, 1, False) == {"participa": False}
    assert all(x["nombre"] != "Vecino 1" for x in service.ranking(1, 2)["destacados"])
    service.participar(1, 1, True)
    ConsorcioRepository(db).asignar_unidad(1, 1, 2)
    assert service.ranking(1, 1)["participa"] is False


def test_externo_no_puede_leer_ni_modificar_reconocimientos(db):
    service = ReconocimientoService(db)
    for operacion in (
        lambda: service.ranking(1, 4),
        lambda: service.obtener(1, 4),
        lambda: service.participar(1, 4, False),
    ):
        with pytest.raises(HTTPException) as error:
            operacion()
        assert error.value.status_code == 403
    assert service.ranking(2, 4)["participa"] is True


def test_sin_unidad_no_puede_optar_por_ranking(db):
    service = ReconocimientoService(db)
    with pytest.raises(HTTPException) as error:
        service.participar(1, 5, True)
    assert error.value.status_code == 422
    assert service.obtener(1, 5)["unidad_asignada"] is False


def test_respuestas_de_reconocimiento_no_se_almacenan_en_cache(db):
    app = FastAPI()
    app.include_router(router)
    usuario = db.get(Usuario, 1)
    app.dependency_overrides[get_db] = lambda: db
    app.dependency_overrides[get_current_user] = lambda: usuario
    with TestClient(app) as cliente:
        base = "/consorcios/1/reconocimientos"
        respuestas = [
            cliente.get(f"{base}/personales"),
            cliente.get(f"{base}/ranking"),
            cliente.put(f"{base}/participacion", json={"aceptar": True}),
        ]
    for response in respuestas:
        assert response.status_code == 200
        assert response.headers["Cache-Control"] == "private, no-store"
    assert respuestas[-1].json() == {"participa": True}
