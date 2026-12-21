
from unittest.mock import patch

import pytest

from integrations.mercado_pago_client import (
    MercadoPagoClient,
    MercadoPagoError,
)


@pytest.fixture
def cliente():
    with patch(
        "integrations.mercado_pago_client.obtener_configuracion"
    ) as configuracion:
        configuracion.return_value.mercado_pago_access_token = (
            "TOKEN_DE_PRUEBA"
        )

        return MercadoPagoClient()


def test_cliente_sin_credenciales():
    with patch(
        "integrations.mercado_pago_client.obtener_configuracion"
    ) as configuracion:
        configuracion.return_value.mercado_pago_access_token = ""

        with pytest.raises(MercadoPagoError):
            MercadoPagoClient()


def test_obtener_usuario(cliente):
    with patch.object(cliente, "_solicitud") as solicitud:
        solicitud.return_value = {
            "id": 123456,
            "site_id": "MLA",
        }

        resultado = cliente.obtener_usuario()

        assert resultado["site_id"] == "MLA"

        solicitud.assert_called_once_with(
            metodo="GET",
            endpoint="/users/me",
        )


def test_crear_suscripcion(cliente):
    with patch.object(cliente, "_solicitud") as solicitud:
        solicitud.return_value = {
            "id": "suscripcion-test",
            "status": "pending",
            "init_point": "https://example.com/checkout",
        }

        resultado = cliente.crear_suscripcion(
            motivo="MiniLoop Consorcios",
            referencia_externa="miniloop-test-1",
            email_pagador="comprador@example.com",
            monto=120000,
            url_retorno="https://example.com/retorno",
        )

        assert resultado["status"] == "pending"

        solicitud.assert_called_once_with(
            metodo="POST",
            endpoint="/preapproval",
            datos={
                "reason": "MiniLoop Consorcios",
                "external_reference": "miniloop-test-1",
                "payer_email": "comprador@example.com",
                "auto_recurring": {
                    "frequency": 1,
                    "frequency_type": "months",
                    "transaction_amount": 120000,
                    "currency_id": "ARS",
                },
                "back_url": "https://example.com/retorno",
                "status": "pending",
            },
        )


def test_obtener_suscripcion(cliente):
    with patch.object(cliente, "_solicitud") as solicitud:
        solicitud.return_value = {
            "id": "suscripcion-test",
            "status": "authorized",
        }

        resultado = cliente.obtener_suscripcion(
            "suscripcion-test"
        )

        assert resultado["status"] == "authorized"

        solicitud.assert_called_once_with(
            metodo="GET",
            endpoint="/preapproval/suscripcion-test",
        )


@pytest.mark.parametrize(
    "url_no_permitida",
    [
        "http://api.mercadopago.com",
        "https://example.com",
        "file:///tmp",
    ],
    ids=[
        "protocolo_http",
        "dominio_no_autorizado",
        "protocolo_file",
    ],
)
def test_rechazar_url_no_permitida(cliente, url_no_permitida):
    with patch.object(cliente, "BASE_URL", url_no_permitida):
        with patch(
            "integrations.mercado_pago_client.urlopen"
        ) as conexion:
            with pytest.raises(
                MercadoPagoError,
                match="URL de Mercado Pago no permitida",
            ):
                cliente.obtener_usuario()

            conexion.assert_not_called()
