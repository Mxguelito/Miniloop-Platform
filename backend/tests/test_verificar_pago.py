from types import SimpleNamespace
from unittest.mock import Mock, patch

import pytest
from fastapi import HTTPException

from controllers.consorcio_controller import verificar_pago
from integrations.mercado_pago_client import MercadoPagoError
from services.cobro_suscripcion_service import CobroSuscripcionService


@pytest.fixture
def contexto():
    db = Mock()
    usuario = SimpleNamespace(id=7)
    with (
        patch("controllers.consorcio_controller.SuscripcionService") as servicio,
        patch("controllers.consorcio_controller.MercadoPagoClient") as cliente,
        patch("controllers.consorcio_controller.CobroSuscripcionService") as cobros,
    ):
        servicio.return_value.consorcio_repository.es_administrador.return_value = True
        suscripcion = SimpleNamespace(estado="PENDIENTE", mercado_pago_id="mp-123")
        servicio.return_value.repository.obtener_ultima.return_value = suscripcion
        cliente.return_value._solicitud.return_value = {"results": []}
        yield db, usuario, servicio, cliente, cobros, suscripcion


def ejecutar(contexto):
    return verificar_pago(3, contexto[0], contexto[1])


def test_rechaza_no_administrador(contexto):
    _, _, servicio, cliente, cobros, _ = contexto
    servicio.return_value.consorcio_repository.es_administrador.return_value = False
    with pytest.raises(HTTPException) as error:
        ejecutar(contexto)
    assert error.value.status_code == 403
    cliente.assert_not_called()
    cobros.assert_not_called()


def test_no_consulta_suscripcion_activa(contexto):
    _, _, _, cliente, cobros, suscripcion = contexto
    suscripcion.estado = "ACTIVA"
    assert ejecutar(contexto) == {"verificado": False}
    cliente.assert_not_called()
    cobros.assert_not_called()


def test_rechaza_suscripcion_sin_checkout(contexto):
    _, _, _, cliente, _, suscripcion = contexto
    suscripcion.mercado_pago_id = None
    with pytest.raises(HTTPException) as error:
        ejecutar(contexto)
    assert error.value.status_code == 409
    cliente.assert_not_called()


def test_ignora_cobros_ajenos_y_no_aprobados(contexto):
    _, _, _, cliente, cobros, _ = contexto
    cliente.return_value._solicitud.return_value = {"results": [
        {"id": 1, "preapproval_id": "otro", "payment": {"status": "approved"}},
        {"id": 2, "preapproval_id": "mp-123", "payment": {"status": "pending"}},
    ]}
    assert ejecutar(contexto) == {"verificado": False}
    cobros.assert_not_called()


def test_delega_cobro_aprobado_al_servicio(contexto):
    db, _, _, cliente, cobros, _ = contexto
    cliente.return_value._solicitud.return_value = {"results": [
        {"id": 123, "preapproval_id": "mp-123", "payment": {"status": "approved"}},
    ]}
    assert ejecutar(contexto) == {"verificado": True}
    cliente.return_value._solicitud.assert_called_once_with(
        metodo="GET",
        endpoint="/authorized_payments/search?preapproval_id=mp-123&limit=12&offset=0",
    )
    cobros.assert_called_once_with(db)
    cobros.return_value.procesar.assert_called_once_with(
        "123", suscripcion_esperada="mp-123",
    )


def test_error_proveedor(contexto):
    db, _, _, cliente, cobros, _ = contexto
    cliente.return_value._solicitud.side_effect = MercadoPagoError("Error simulado")
    with pytest.raises(HTTPException) as error:
        ejecutar(contexto)
    assert error.value.status_code == 502
    db.rollback.assert_called_once()
    cobros.assert_not_called()


def test_servicio_rechaza_factura_de_otra_suscripcion():
    db = Mock()
    servicio = CobroSuscripcionService(db)
    servicio.repository = Mock()
    with patch("services.cobro_suscripcion_service.MercadoPagoClient") as cliente:
        cliente.return_value.obtener_cobro_suscripcion.return_value = {
            "id": 123, "preapproval_id": "otra-suscripcion",
        }
        with pytest.raises(MercadoPagoError, match="no corresponde"):
            servicio.procesar("123", suscripcion_esperada="mp-123")
        cliente.return_value.obtener_pago.assert_not_called()
    servicio.repository.crear.assert_not_called()
    db.rollback.assert_called_once()
    db.commit.assert_not_called()
