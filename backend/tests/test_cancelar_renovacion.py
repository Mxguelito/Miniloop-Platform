from datetime import datetime, timezone
from types import SimpleNamespace
from unittest.mock import MagicMock, patch

import pytest
from fastapi import HTTPException

from services.suscripcion_service import SuscripcionService
from integrations.mercado_pago_client import MercadoPagoError


@pytest.fixture
def escenario():
    db = MagicMock()
    service = SuscripcionService(db)

    service.repository = MagicMock()
    service.consorcio_repository = MagicMock()

    service.consorcio_repository.es_administrador.return_value = True

    usuario = SimpleNamespace(id=1)

    suscripcion = SimpleNamespace(
        id=4,
        consorcio_id=2,
        estado="ACTIVA",
        renovacion_automatica=True,
        mercado_pago_id="suscripcion-test-123",
        fecha_vencimiento=datetime(
            2027, 1, 12,
            tzinfo=timezone.utc,
        ),
    )

    service.repository.obtener_ultima.return_value = suscripcion

    return service, usuario, suscripcion, db


# =========================
# CANCELACION CORRECTA
# =========================

@patch("services.suscripcion_service.MercadoPagoClient")
def test_cancelar_renovacion_correctamente(cliente, escenario):
    service, usuario, suscripcion, db = escenario

    vencimiento_original = suscripcion.fecha_vencimiento

    cliente.return_value.cancelar_suscripcion.return_value = {
        "status": "cancelled",
    }

    resultado = service.cancelar_renovacion(2, usuario)

    assert resultado["renovacion_automatica"] is False
    assert suscripcion.renovacion_automatica is False
    assert suscripcion.estado == "ACTIVA"
    assert suscripcion.fecha_vencimiento == vencimiento_original

    cliente.return_value.cancelar_suscripcion.assert_called_once_with(
        "suscripcion-test-123"
    )

    db.commit.assert_called_once()


# =========================
# CANCELACION REPETIDA
# =========================

@patch("services.suscripcion_service.MercadoPagoClient")
def test_cancelar_renovacion_ya_cancelada(cliente, escenario):
    service, usuario, suscripcion, db = escenario

    suscripcion.renovacion_automatica = False

    resultado = service.cancelar_renovacion(2, usuario)

    assert resultado["renovacion_automatica"] is False
    assert suscripcion.estado == "ACTIVA"

    cliente.assert_not_called()


# =========================
# SIN PERMISOS
# =========================

@patch("services.suscripcion_service.MercadoPagoClient")
def test_cancelar_renovacion_sin_permisos(cliente, escenario):
    service, usuario, suscripcion, db = escenario

    service.consorcio_repository.es_administrador.return_value = False

    with pytest.raises(HTTPException) as error:
        service.cancelar_renovacion(2, usuario)

    assert error.value.status_code == 403

    cliente.assert_not_called()
    db.commit.assert_not_called()


# =========================
# SUSCRIPCION INEXISTENTE
# =========================

def test_cancelar_renovacion_inexistente(escenario):
    service, usuario, suscripcion, db = escenario

    service.repository.obtener_ultima.return_value = None

    with pytest.raises(HTTPException) as error:
        service.cancelar_renovacion(2, usuario)

    assert error.value.status_code == 404

    db.rollback.assert_called_once()


# =========================
# SUSCRIPCION NO ACTIVA
# =========================

@pytest.mark.parametrize(
    "estado",
    ["PENDIENTE", "VENCIDA", "CANCELADA"],
)
def test_cancelar_renovacion_no_activa(escenario, estado):
    service, usuario, suscripcion, db = escenario

    suscripcion.estado = estado

    with pytest.raises(HTTPException) as error:
        service.cancelar_renovacion(2, usuario)

    assert error.value.status_code == 409

    db.commit.assert_not_called()


# =========================
# SIN VINCULACION EXTERNA
# =========================

def test_cancelar_renovacion_sin_mercado_pago(escenario):
    service, usuario, suscripcion, db = escenario

    suscripcion.mercado_pago_id = None

    with pytest.raises(HTTPException) as error:
        service.cancelar_renovacion(2, usuario)

    assert error.value.status_code == 409

    db.commit.assert_not_called()


# =========================
# ERROR DE MERCADO PAGO
# =========================

@patch("services.suscripcion_service.MercadoPagoClient")
def test_cancelar_renovacion_error_externo(cliente, escenario):
    service, usuario, suscripcion, db = escenario

    cliente.return_value.cancelar_suscripcion.side_effect = (
        MercadoPagoError("Error externo")
    )

    with pytest.raises(HTTPException) as error:
        service.cancelar_renovacion(2, usuario)

    assert error.value.status_code == 502
    assert suscripcion.renovacion_automatica is True

    db.rollback.assert_called_once()
    db.commit.assert_not_called()


# =========================
# CANCELACION NO CONFIRMADA
# =========================

@patch("services.suscripcion_service.MercadoPagoClient")
def test_cancelar_renovacion_no_confirmada(cliente, escenario):
    service, usuario, suscripcion, db = escenario

    cliente.return_value.cancelar_suscripcion.return_value = {
        "status": "authorized",
    }

    with pytest.raises(HTTPException) as error:
        service.cancelar_renovacion(2, usuario)

    assert error.value.status_code == 502
    assert suscripcion.renovacion_automatica is True

    db.rollback.assert_called_once()
    db.commit.assert_not_called()