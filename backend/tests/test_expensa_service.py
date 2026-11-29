
from datetime import date
from decimal import Decimal
from unittest.mock import MagicMock

import pytest
from fastapi import HTTPException

from services.expensa_service import ExpensaService


@pytest.fixture
def escenario():
    db = MagicMock()
    service = ExpensaService(db)

    service.consorcio_repository = MagicMock()
    service.unidad_repository = MagicMock()
    service.expensa_repository = MagicMock()

    usuario = MagicMock()
    usuario.id = 1

    consorcio = MagicMock()
    consorcio.id = 10
    consorcio.nombre = "Consorcio de prueba"

    unidad = MagicMock()
    unidad.id = 100
    unidad.identificador = "PB-A"

    expensa = MagicMock()
    expensa.id = 500
    expensa.unidad_id = 100
    expensa.mes = 12
    expensa.anio = 2026
    expensa.monto = Decimal("39800.00")
    expensa.estado = "PAGADA"
    expensa.fecha_pago = date(2026, 12, 10)

    service.consorcio_repository.es_miembro.return_value = True
    service.consorcio_repository.es_administrador.return_value = False
    service.consorcio_repository.obtener_unidad_usuario.return_value = 100
    service.consorcio_repository.buscar_por_id.return_value = consorcio

    service.unidad_repository.listar_por_consorcio.return_value = [unidad]
    service.expensa_repository.buscar_por_id.return_value = expensa

    return service, usuario, expensa


# CP-EXP-01: Administrador autorizado
def test_comprobante_administrador(escenario):
    service, usuario, expensa = escenario

    service.consorcio_repository.es_administrador.return_value = True
    service.consorcio_repository.obtener_unidad_usuario.return_value = None

    resultado = service.obtener_comprobante_pago(10, 500, usuario)

    assert resultado["expensa_id"] == 500
    assert resultado["consorcio_id"] == 10
    assert resultado["monto"] == Decimal("39800.00")


# CP-EXP-02: Miembro consulta su comprobante
def test_comprobante_unidad_propia(escenario):
    service, usuario, expensa = escenario

    resultado = service.obtener_comprobante_pago(10, 500, usuario)

    assert resultado["unidad_id"] == 100
    assert resultado["estado"] == "PAGADA"
    assert resultado["fecha_pago"] == "2026-12-10"


# CP-EXP-03: Miembro consulta comprobante ajeno
def test_comprobante_unidad_ajena(escenario):
    service, usuario, expensa = escenario

    service.consorcio_repository.obtener_unidad_usuario.return_value = 200

    with pytest.raises(HTTPException) as error:
        service.obtener_comprobante_pago(10, 500, usuario)

    assert error.value.status_code == 403
    assert error.value.detail == "No tenés acceso a este comprobante"


# CP-EXP-04: Usuario externo al consorcio
def test_comprobante_usuario_externo(escenario):
    service, usuario, expensa = escenario

    service.consorcio_repository.es_miembro.return_value = False

    with pytest.raises(HTTPException) as error:
        service.obtener_comprobante_pago(10, 500, usuario)

    assert error.value.status_code == 403
    assert error.value.detail == "No pertenecés a este consorcio"

    service.expensa_repository.buscar_por_id.assert_not_called()


# CP-EXP-05: Expensa inexistente
def test_comprobante_expensa_inexistente(escenario):
    service, usuario, expensa = escenario

    service.expensa_repository.buscar_por_id.return_value = None

    with pytest.raises(HTTPException) as error:
        service.obtener_comprobante_pago(10, 500, usuario)

    assert error.value.status_code == 404
    assert error.value.detail == "Expensa no encontrada"


# CP-EXP-06: Expensa de otro consorcio
def test_comprobante_otro_consorcio(escenario):
    service, usuario, expensa = escenario

    service.consorcio_repository.es_administrador.return_value = True
    service.unidad_repository.listar_por_consorcio.return_value = []

    with pytest.raises(HTTPException) as error:
        service.obtener_comprobante_pago(10, 500, usuario)

    assert error.value.status_code == 404
    assert error.value.detail == "La expensa no pertenece al consorcio"


# CP-EXP-07: Expensa pendiente
def test_comprobante_expensa_pendiente(escenario):
    service, usuario, expensa = escenario

    expensa.estado = "PENDIENTE"

    with pytest.raises(HTTPException) as error:
        service.obtener_comprobante_pago(10, 500, usuario)

    assert error.value.status_code == 409
    assert error.value.detail == "La expensa todavía no fue pagada"


# CP-EXP-08: Miembro sin unidad asignada
def test_comprobante_miembro_sin_unidad(escenario):
    service, usuario, expensa = escenario

    service.consorcio_repository.obtener_unidad_usuario.return_value = None

    with pytest.raises(HTTPException) as error:
        service.obtener_comprobante_pago(10, 500, usuario)

    assert error.value.status_code == 403


# CP-EXP-09: Consorcio inexistente
def test_comprobante_consorcio_inexistente(escenario):
    service, usuario, expensa = escenario

    service.consorcio_repository.buscar_por_id.return_value = None

    with pytest.raises(HTTPException) as error:
        service.obtener_comprobante_pago(10, 500, usuario)

    assert error.value.status_code == 404
    assert error.value.detail == "Consorcio no encontrado"
