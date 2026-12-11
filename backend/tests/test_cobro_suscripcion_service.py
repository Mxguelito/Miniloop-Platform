
from datetime import datetime, timedelta, timezone
from decimal import Decimal
from types import SimpleNamespace
from unittest.mock import Mock

import pytest
import main  # noqa: F401

from integrations.mercado_pago_client import MercadoPagoError
from services.cobro_suscripcion_service import (
    CobroSuscripcionService,
)


@pytest.fixture
def contexto(monkeypatch):

    ahora = datetime.now(timezone.utc)

    db = Mock()
    cliente = Mock()

    monkeypatch.setattr(
        "services.cobro_suscripcion_service.MercadoPagoClient",
        lambda: cliente,
    )

    servicio = CobroSuscripcionService(db)

    servicio.repository = Mock()
    servicio.suscripcion_repository = Mock()

    suscripcion = SimpleNamespace(
        id=1,
        estado="PENDIENTE",
        mercado_pago_id="suscripcion-123",
        referencia_externa="miniloop-123",
        precio_contratado=Decimal("120000.00"),
        moneda="ARS",
        fecha_creacion=ahora - timedelta(days=1),
    )

    factura = {
        "id": 1001,
        "preapproval_id": "suscripcion-123",
        "external_reference": "miniloop-123",
        "transaction_amount": 120000,
        "currency_id": "ARS",
        "payment": {
            "id": 2001,
            "status": "approved",
        },
    }

    pago = {
        "id": 2001,
        "status": "approved",
        "status_detail": "accredited",
        "transaction_amount": 120000,
        "currency_id": "ARS",
        "date_approved": ahora.isoformat(),
    }

    cliente.obtener_cobro_suscripcion.return_value = factura
    cliente.obtener_pago.return_value = pago

    servicio.suscripcion_repository \
        .obtener_por_mercado_pago_id.return_value = suscripcion

    servicio.repository \
        .obtener_por_mercado_pago_id.return_value = None

    return SimpleNamespace(
        db=db,
        cliente=cliente,
        servicio=servicio,
        suscripcion=suscripcion,
        factura=factura,
        pago=pago,
    )


# =========================
# COBRO APROBADO
# =========================


def test_registrar_cobro_aprobado(contexto):

    cobro = contexto.servicio.procesar("1001")

    assert cobro.suscripcion_id == 1
    assert cobro.mercado_pago_cobro_id == "1001"
    assert cobro.monto == Decimal("120000.00")
    assert cobro.moneda == "ARS"

    contexto.cliente.obtener_cobro_suscripcion \
        .assert_called_once_with("1001")

    contexto.cliente.obtener_pago \
        .assert_called_once_with("2001")

    contexto.servicio.suscripcion_repository \
        .obtener_por_mercado_pago_id.assert_called_once_with(
            "suscripcion-123",
            bloquear=True,
        )

    contexto.servicio.repository.crear \
        .assert_called_once_with(cobro)

    contexto.db.commit.assert_called_once()
    contexto.db.rollback.assert_not_called()


# =========================
# COBRO DUPLICADO
# =========================


def test_no_registrar_cobro_duplicado(contexto):

    existente = SimpleNamespace(
        id=10,
        suscripcion_id=1,
    )

    contexto.servicio.repository \
        .obtener_por_mercado_pago_id.return_value = existente

    resultado = contexto.servicio.procesar("1001")

    assert resultado is existente

    contexto.servicio.repository.crear.assert_not_called()
    contexto.db.commit.assert_called_once()


# =========================
# PAGOS NO APROBADOS
# =========================


@pytest.mark.parametrize(
    "estado",
    ["pending", "rejected", "in_process"],
)
def test_ignorar_factura_no_aprobada(contexto, estado):

    contexto.factura["payment"]["status"] = estado

    resultado = contexto.servicio.procesar("1001")

    assert resultado is None

    contexto.cliente.obtener_pago.assert_not_called()
    contexto.servicio.repository.crear.assert_not_called()
    contexto.db.commit.assert_not_called()


def test_ignorar_pago_efectivo_rechazado(contexto):

    contexto.pago["status"] = "rejected"

    resultado = contexto.servicio.procesar("1001")

    assert resultado is None

    contexto.servicio.repository.crear.assert_not_called()
    contexto.db.commit.assert_not_called()


def test_ignorar_pago_no_acreditado(contexto):

    contexto.pago["status_detail"] = "pending_review"

    resultado = contexto.servicio.procesar("1001")

    assert resultado is None

    contexto.servicio.repository.crear.assert_not_called()
    contexto.db.commit.assert_not_called()


def test_ignorar_factura_sin_pago(contexto):

    contexto.factura["payment"] = None

    assert contexto.servicio.procesar("1001") is None

    contexto.cliente.obtener_pago.assert_not_called()
    contexto.servicio.repository.crear.assert_not_called()


# =========================
# VALIDACIONES DE SEGURIDAD
# =========================


@pytest.mark.parametrize(
    "campo, valor",
    [
        ("transaction_amount", 100),
        ("transaction_amount", -120000),
        ("transaction_amount", "NaN"),
        ("transaction_amount", None),
        ("currency_id", "USD"),
        ("id", 9999),
        ("date_approved", "fecha-invalida"),
        ("date_approved", None),
        ("date_approved", "2020-01-01T10:00:00"),
        ("date_approved", "2020-01-01T10:00:00+00:00"),
    ],
)
def test_rechazar_pago_invalido(contexto, campo, valor):

    contexto.pago[campo] = valor

    with pytest.raises(MercadoPagoError):
        contexto.servicio.procesar("1001")

    contexto.servicio.repository.crear.assert_not_called()
    contexto.db.commit.assert_not_called()
    contexto.db.rollback.assert_called_once()


@pytest.mark.parametrize(
    "campo, valor",
    [
        ("id", 9999),
        ("external_reference", "referencia-incorrecta"),
        ("preapproval_id", None),
        ("transaction_amount", 100),
        ("currency_id", "USD"),
    ],
)
def test_rechazar_factura_invalida(contexto, campo, valor):

    contexto.factura[campo] = valor

    with pytest.raises(MercadoPagoError):
        contexto.servicio.procesar("1001")

    contexto.servicio.repository.crear.assert_not_called()
    contexto.db.commit.assert_not_called()
    contexto.db.rollback.assert_called_once()


def test_rechazar_suscripcion_inexistente(contexto):

    contexto.servicio.suscripcion_repository \
        .obtener_por_mercado_pago_id.return_value = None

    with pytest.raises(MercadoPagoError):
        contexto.servicio.procesar("1001")

    contexto.servicio.repository.crear.assert_not_called()
    contexto.db.rollback.assert_called_once()


def test_rechazar_cobro_de_otra_suscripcion(contexto):

    contexto.servicio.repository \
        .obtener_por_mercado_pago_id.return_value = SimpleNamespace(
            id=10,
            suscripcion_id=99,
        )

    with pytest.raises(MercadoPagoError):
        contexto.servicio.procesar("1001")

    contexto.servicio.repository.crear.assert_not_called()
    contexto.db.rollback.assert_called_once()


@pytest.mark.parametrize(
    "cobro_id",
    ["", "abc", "../1001", "-1", "0"],
)
def test_rechazar_identificador_invalido(contexto, cobro_id):

    with pytest.raises(MercadoPagoError):
        contexto.servicio.procesar(cobro_id)

    contexto.cliente.obtener_cobro_suscripcion.assert_not_called()
    contexto.servicio.repository.crear.assert_not_called()
    contexto.db.rollback.assert_called_once()


# =========================
# MANEJO DE ERRORES
# =========================


def test_error_mercado_pago(contexto):

    contexto.cliente.obtener_cobro_suscripcion.side_effect = (
        MercadoPagoError("Servicio no disponible")
    )

    with pytest.raises(MercadoPagoError):
        contexto.servicio.procesar("1001")

    contexto.servicio.repository.crear.assert_not_called()
    contexto.db.rollback.assert_called_once()


def test_error_persistencia(contexto):

    contexto.servicio.repository.crear.side_effect = (
        RuntimeError("Error de base de datos")
    )

    with pytest.raises(RuntimeError):
        contexto.servicio.procesar("1001")

    contexto.db.commit.assert_not_called()
    contexto.db.rollback.assert_called_once()


def test_error_commit(contexto):

    contexto.db.commit.side_effect = RuntimeError(
        "Error al confirmar la transacción"
    )

    with pytest.raises(RuntimeError):
        contexto.servicio.procesar("1001")

    contexto.db.rollback.assert_called_once()
