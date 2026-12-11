
from unittest.mock import Mock, patch

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient

from controllers.webhook_controller import router
from database import get_db
from integrations.mercado_pago_client import MercadoPagoError


# =========================
# CONFIGURACION DE PRUEBAS
# =========================

@pytest.fixture
def contexto():

    app = FastAPI()
    app.include_router(router)

    db = Mock()

    app.dependency_overrides[get_db] = lambda: db

    with (
        patch(
            "controllers.webhook_controller.MercadoPagoWebhook"
        ) as webhook,
        patch(
            "controllers.webhook_controller.CobroSuscripcionService"
        ) as servicio,
    ):

        webhook.return_value.validar_firma.return_value = True

        with TestClient(app) as cliente:

            yield {
                "cliente": cliente,
                "db": db,
                "webhook": webhook,
                "servicio": servicio,
            }

    app.dependency_overrides.clear()


def enviar_notificacion(
    contexto,
    tipo="subscription_authorized_payment",
):

    return contexto["cliente"].post(
        "/webhooks/mercado-pago",
        params={
            "data.id": "1001",
            "type": tipo,
        },
        headers={
            "x-signature": "firma-de-prueba",
            "x-request-id": "request-test-001",
        },
    )


# =========================
# FIRMA INVALIDA
# =========================

def test_webhook_rechaza_firma_invalida(contexto):

    contexto["webhook"].return_value \
        .validar_firma.return_value = False

    respuesta = enviar_notificacion(contexto)

    assert respuesta.status_code == 401

    contexto["webhook"].return_value \
        .validar_firma.assert_called_once_with(
            x_signature="firma-de-prueba",
            x_request_id="request-test-001",
            data_id="1001",
        )

    contexto["servicio"].assert_not_called()


# =========================
# EVENTO NO RELACIONADO
# =========================

def test_webhook_ignora_otro_tipo_de_evento(contexto):

    respuesta = enviar_notificacion(
        contexto,
        tipo="payment",
    )

    assert respuesta.status_code == 200
    assert respuesta.json() == {
        "status": "ignored",
    }

    contexto["servicio"].assert_not_called()


# =========================
# COBRO PROCESADO
# =========================

def test_webhook_procesa_cobro_correctamente(contexto):

    contexto["servicio"].return_value \
        .procesar.return_value = Mock(id=1)

    respuesta = enviar_notificacion(contexto)

    assert respuesta.status_code == 200
    assert respuesta.json() == {
        "status": "processed",
    }

    contexto["servicio"].assert_called_once_with(
        contexto["db"]
    )

    contexto["servicio"].return_value \
        .procesar.assert_called_once_with("1001")


# =========================
# COBRO IGNORADO
# =========================

def test_webhook_ignora_cobro_no_procesable(contexto):

    contexto["servicio"].return_value \
        .procesar.return_value = None

    respuesta = enviar_notificacion(contexto)

    assert respuesta.status_code == 200
    assert respuesta.json() == {
        "status": "ignored",
    }

    contexto["servicio"].return_value \
        .procesar.assert_called_once_with("1001")


# =========================
# ERROR DE MERCADO PAGO
# =========================

def test_webhook_gestiona_error_mercado_pago(contexto):

    contexto["servicio"].return_value \
        .procesar.side_effect = MercadoPagoError(
            "Error simulado de Mercado Pago"
        )

    respuesta = enviar_notificacion(contexto)

    assert respuesta.status_code == 502
    assert respuesta.json() == {
        "detail": "No se pudo procesar el cobro.",
    }

    contexto["servicio"].return_value \
        .procesar.assert_called_once_with("1001")
