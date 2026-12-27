from datetime import datetime, timedelta, timezone
from decimal import Decimal
from unittest.mock import MagicMock

import pytest
from fastapi import HTTPException

from services.suscripcion_service import SuscripcionService


@pytest.fixture
def escenario():

    db = MagicMock()

    usuario = MagicMock()
    usuario.id = 1

    service = SuscripcionService(db)

    service.repository = MagicMock()
    service.consorcio_repository = MagicMock()

    service.consorcio_repository.es_administrador.return_value = True

    ahora = datetime.now(timezone.utc)

    suscripcion = MagicMock()
    suscripcion.id = 4
    suscripcion.consorcio_id = 4
    suscripcion.plan_id = 1
    suscripcion.estado = "ACTIVA"
    suscripcion.precio_contratado = Decimal("120000.00")
    suscripcion.moneda = "ARS"
    suscripcion.fecha_creacion = ahora - timedelta(days=2)
    suscripcion.fecha_inicio = ahora - timedelta(days=1)
    suscripcion.fecha_vencimiento = ahora + timedelta(days=29)

    plan = MagicMock()
    plan.id = 1
    plan.nombre = "Essential"
    plan.limite_unidades = 20

    service.repository.obtener_ultima.return_value = suscripcion

    db.get.return_value = plan

    return service, usuario, db, suscripcion


# =========================
# SUSCRIPCION ACTIVA
# =========================

def test_consultar_suscripcion_activa(escenario):

    service, usuario, db, _ = escenario

    resultado = service.consultar(4, usuario)

    assert resultado.id == 4
    assert resultado.consorcio_id == 4
    assert resultado.plan_nombre == "Essential"
    assert resultado.estado == "ACTIVA"
    assert resultado.vigente is True
    assert resultado.precio_contratado == Decimal("120000.00")
    assert resultado.moneda == "ARS"
    assert resultado.limite_unidades == 20

    db.commit.assert_not_called()


# =========================
# SUSCRIPCION PENDIENTE
# =========================

def test_consultar_suscripcion_pendiente(escenario):

    service, usuario, _, suscripcion = escenario

    suscripcion.estado = "PENDIENTE"
    suscripcion.fecha_inicio = None
    suscripcion.fecha_vencimiento = None

    resultado = service.consultar(4, usuario)

    assert resultado.estado == "PENDIENTE"
    assert resultado.vigente is False
    assert resultado.contratacion_disponible is False


# =========================
# SUSCRIPCION VENCIDA
# =========================

def test_consultar_suscripcion_vencida(escenario):

    service, usuario, _, suscripcion = escenario

    ahora = datetime.now(timezone.utc)

    suscripcion.fecha_inicio = ahora - timedelta(days=31)
    suscripcion.fecha_vencimiento = ahora - timedelta(days=1)

    resultado = service.consultar(4, usuario)

    assert resultado.vigente is False


# =========================
# SUSCRIPCION CANCELADA
# =========================

def test_consultar_suscripcion_cancelada(escenario):

    service, usuario, _, suscripcion = escenario

    suscripcion.estado = "CANCELADA"

    resultado = service.consultar(4, usuario)

    assert resultado.estado == "CANCELADA"
    assert resultado.vigente is False


# =========================
# USUARIO SIN PERMISOS
# =========================

def test_consultar_suscripcion_sin_permisos(escenario):

    service, usuario, _, _ = escenario

    service.consorcio_repository.es_administrador.return_value = False

    with pytest.raises(HTTPException) as error:

        service.consultar(4, usuario)

    assert error.value.status_code == 403

    service.repository.obtener_ultima.assert_not_called()


# =========================
# SUSCRIPCION INEXISTENTE
# =========================

def test_consultar_suscripcion_inexistente(escenario):

    service, usuario, _, _ = escenario

    service.repository.obtener_ultima.return_value = None

    with pytest.raises(HTTPException) as error:

        service.consultar(4, usuario)

    assert error.value.status_code == 404


# =========================
# PLAN INEXISTENTE
# =========================

def test_consultar_suscripcion_sin_plan(escenario):

    service, usuario, db, _ = escenario

    db.get.return_value = None

    with pytest.raises(HTTPException) as error:

        service.consultar(4, usuario)

    assert error.value.status_code == 409