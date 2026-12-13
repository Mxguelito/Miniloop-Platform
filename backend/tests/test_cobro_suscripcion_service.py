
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
    servicio.consorcio_repository = Mock()

    consorcio = SimpleNamespace(
        id=1,
        estado="PENDIENTE_PAGO",
    )

    suscripcion = SimpleNamespace(
        id=1,
        consorcio_id=1,
        estado="PENDIENTE",
        mercado_pago_id="suscripcion-123",
        referencia_externa="miniloop-123",
        precio_contratado=Decimal("120000.00"),
        moneda="ARS",
        fecha_creacion=ahora - timedelta(days=1),
        fecha_inicio=None,
        fecha_vencimiento=None,
        renovacion_automatica=True,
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

    servicio.consorcio_repository \
        .buscar_por_id.return_value = consorcio

    servicio.repository \
        .obtener_por_mercado_pago_id.return_value = None

    servicio.repository \
        .obtener_por_pago_id.return_value = None

    return SimpleNamespace(
        db=db,
        cliente=cliente,
        servicio=servicio,
        consorcio=consorcio,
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
    assert cobro.mercado_pago_pago_id == "2001"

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
        mercado_pago_pago_id="2001",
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




# =========================
# DUPLICADOS POR PAGO EFECTIVO
# =========================


def test_rechazar_pago_ya_registrado(contexto):

    contexto.servicio.repository \
        .obtener_por_pago_id.return_value = SimpleNamespace(
            id=10,
            suscripcion_id=1,
            mercado_pago_cobro_id="9999",
            mercado_pago_pago_id="2001",
        )

    with pytest.raises(MercadoPagoError):
        contexto.servicio.procesar("1001")

    contexto.servicio.repository.obtener_por_pago_id \
        .assert_called_once_with("2001")

    contexto.servicio.repository.crear.assert_not_called()
    contexto.db.commit.assert_not_called()
    contexto.db.rollback.assert_called_once()


def test_rechazar_factura_con_otro_pago(contexto):

    contexto.servicio.repository \
        .obtener_por_mercado_pago_id.return_value = SimpleNamespace(
            id=10,
            suscripcion_id=1,
            mercado_pago_pago_id="9999",
        )

    with pytest.raises(MercadoPagoError):
        contexto.servicio.procesar("1001")

    contexto.servicio.repository.crear.assert_not_called()
    contexto.db.commit.assert_not_called()
    contexto.db.rollback.assert_called_once()




# =========================
# VENCIMIENTO MENSUAL
# =========================


@pytest.mark.parametrize(
    "inicio, esperado",
    [
        ("2026-12-10", "2027-01-10"),
        ("2027-01-31", "2027-02-28"),
        ("2028-01-31", "2028-02-29"),
        ("2027-06-15", "2027-07-15"),
        ("2027-03-31", "2027-04-30"),
    ],
)
def test_sumar_mes(inicio, esperado):

    fecha = datetime.fromisoformat(inicio).replace(
        hour=12,
        tzinfo=timezone.utc,
    )

    vencimiento = CobroSuscripcionService._sumar_mes(
        fecha
    )

    assert vencimiento.date().isoformat() == esperado
    assert vencimiento.hour == fecha.hour
    assert vencimiento.tzinfo == fecha.tzinfo



# =========================
# ACTIVACION DE SUSCRIPCION
# =========================


def test_activar_suscripcion_con_primer_pago(contexto):

    cobro = contexto.servicio.procesar("1001")

    suscripcion = contexto.suscripcion

    assert suscripcion.estado == "ACTIVA"

    assert suscripcion.fecha_inicio == (
        cobro.fecha_aprobacion
    )

    assert suscripcion.fecha_vencimiento == (
        contexto.servicio._sumar_mes(
            cobro.fecha_aprobacion
        )
    )

    contexto.db.commit.assert_called_once()
    contexto.db.rollback.assert_not_called()


def test_no_activar_suscripcion_sin_pago(contexto):

    contexto.pago["status"] = "rejected"

    resultado = contexto.servicio.procesar("1001")

    assert resultado is None
    assert contexto.suscripcion.estado == "PENDIENTE"
    assert contexto.suscripcion.fecha_inicio is None
    assert contexto.suscripcion.fecha_vencimiento is None

    contexto.db.commit.assert_not_called()


def test_no_activar_suscripcion_con_cobro_duplicado(
    contexto,
):

    contexto.servicio.repository \
        .obtener_por_mercado_pago_id.return_value = (
            SimpleNamespace(
                id=10,
                suscripcion_id=1,
                mercado_pago_pago_id="2001",
            )
        )

    contexto.servicio.procesar("1001")

    assert contexto.suscripcion.estado == "PENDIENTE"
    assert contexto.suscripcion.fecha_inicio is None
    assert contexto.suscripcion.fecha_vencimiento is None

    contexto.servicio.repository.crear.assert_not_called()



# =========================
# RENOVACION DE SUSCRIPCION
# =========================


def test_renovar_suscripcion_activa(contexto):

    suscripcion = contexto.suscripcion

    ahora = datetime.fromisoformat(
        contexto.pago["date_approved"]
    )

    suscripcion.estado = "ACTIVA"
    suscripcion.fecha_inicio = ahora - timedelta(days=15)
    suscripcion.fecha_vencimiento = ahora + timedelta(days=15)

    inicio_anterior = suscripcion.fecha_inicio
    vencimiento_anterior = suscripcion.fecha_vencimiento

    contexto.servicio.procesar("1001")

    assert suscripcion.estado == "ACTIVA"
    assert suscripcion.fecha_inicio == inicio_anterior

    assert suscripcion.fecha_vencimiento == (
        contexto.servicio._sumar_mes(
            vencimiento_anterior
        )
    )

    contexto.db.commit.assert_called_once()


@pytest.mark.parametrize(
    "estado",
    ["ACTIVA", "VENCIDA"],
)
def test_renovar_suscripcion_vencida(contexto, estado):

    suscripcion = contexto.suscripcion

    ahora = datetime.fromisoformat(
        contexto.pago["date_approved"]
    )

    suscripcion.estado = estado
    suscripcion.fecha_inicio = ahora - timedelta(days=40)
    suscripcion.fecha_vencimiento = ahora - timedelta(days=10)

    cobro = contexto.servicio.procesar("1001")

    assert suscripcion.estado == "ACTIVA"

    assert suscripcion.fecha_vencimiento == (
        contexto.servicio._sumar_mes(
            cobro.fecha_aprobacion
        )
    )


def test_no_reactivar_suscripcion_cancelada(contexto):

    suscripcion = contexto.suscripcion
    suscripcion.estado = "CANCELADA"

    contexto.servicio.procesar("1001")

    assert suscripcion.estado == "CANCELADA"
    assert suscripcion.fecha_inicio is None
    assert suscripcion.fecha_vencimiento is None


def test_no_renovar_con_pago_duplicado(contexto):

    suscripcion = contexto.suscripcion

    ahora = datetime.now(timezone.utc)

    suscripcion.estado = "ACTIVA"
    suscripcion.fecha_inicio = ahora - timedelta(days=10)
    suscripcion.fecha_vencimiento = ahora + timedelta(days=20)

    vencimiento_anterior = suscripcion.fecha_vencimiento

    contexto.servicio.repository \
        .obtener_por_mercado_pago_id.return_value = (
            SimpleNamespace(
                id=10,
                suscripcion_id=1,
                mercado_pago_pago_id="2001",
            )
        )

    contexto.servicio.procesar("1001")

    assert suscripcion.fecha_vencimiento == (
        vencimiento_anterior
    )

    contexto.servicio.repository.crear.assert_not_called()




# =========================
# ACTIVACION DEL CONSORCIO
# =========================


def test_activar_consorcio_con_primer_pago(contexto):

    assert contexto.consorcio.estado == "PENDIENTE_PAGO"
    assert contexto.suscripcion.estado == "PENDIENTE"

    contexto.servicio.procesar("1001")

    assert contexto.consorcio.estado == "ACTIVO"
    assert contexto.suscripcion.estado == "ACTIVA"

    contexto.servicio.consorcio_repository \
        .buscar_por_id.assert_called_once_with(1)

    contexto.db.commit.assert_called_once()
    contexto.db.rollback.assert_not_called()


def test_no_activar_consorcio_con_pago_rechazado(contexto):

    contexto.factura["payment"]["status"] = "rejected"

    resultado = contexto.servicio.procesar("1001")

    assert resultado is None
    assert contexto.consorcio.estado == "PENDIENTE_PAGO"
    assert contexto.suscripcion.estado == "PENDIENTE"

    contexto.servicio.consorcio_repository \
        .buscar_por_id.assert_not_called()

    contexto.db.commit.assert_not_called()


def test_no_activar_consorcio_con_suscripcion_cancelada(contexto):

    contexto.suscripcion.estado = "CANCELADA"

    contexto.servicio.procesar("1001")

    assert contexto.suscripcion.estado == "CANCELADA"
    assert contexto.consorcio.estado == "PENDIENTE_PAGO"

    contexto.servicio.consorcio_repository \
        .buscar_por_id.assert_not_called()


def test_error_si_consorcio_no_existe(contexto):

    contexto.servicio.consorcio_repository \
        .buscar_por_id.return_value = None

    with pytest.raises(MercadoPagoError):
        contexto.servicio.procesar("1001")

    contexto.db.rollback.assert_called_once()
    contexto.db.commit.assert_not_called()



def test_no_reactivar_suscripcion_vencida_sin_renovacion(contexto):
    suscripcion = contexto.suscripcion

    ahora = datetime.fromisoformat(
        contexto.pago["date_approved"]
    )

    suscripcion.estado = "VENCIDA"
    suscripcion.renovacion_automatica = False
    suscripcion.fecha_inicio = ahora - timedelta(days=40)
    suscripcion.fecha_vencimiento = ahora - timedelta(days=10)

    vencimiento_original = suscripcion.fecha_vencimiento

    contexto.servicio.procesar("1001")

    assert suscripcion.estado == "VENCIDA"
    assert suscripcion.renovacion_automatica is False
    assert suscripcion.fecha_vencimiento == vencimiento_original
