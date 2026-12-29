
from datetime import date
from decimal import Decimal
from unittest.mock import MagicMock

import pytest
from fastapi import HTTPException

from schemas.ingreso import IngresoCreate
from services.ingreso_service import IngresoService


# =========================
# FIXTURE
# =========================

@pytest.fixture
def escenario():
    db = MagicMock()
    service = IngresoService(db)

    service.consorcio_repository = MagicMock()
    service.ingreso_repository = MagicMock()

    usuario = MagicMock()
    usuario.id = 1

    ingresos = [
        MagicMock(
            id=1,
            consorcio_id=10,
            concepto="Pago expensa - Unidad PB-A",
            monto=Decimal("6500.00"),
            fecha=date(2026, 11, 29),
            tipo="EXPENSA"
        ),
        MagicMock(
            id=2,
            consorcio_id=10,
            concepto="Pago expensa - Unidad PB-B",
            monto=Decimal("8500.00"),
            fecha=date(2026, 11, 29),
            tipo="EXPENSA"
        ),
        MagicMock(
            id=3,
            consorcio_id=10,
            concepto="Alquiler de espacio común",
            monto=Decimal("20000.00"),
            fecha=date(2026, 11, 29),
            tipo="MANUAL"
        )
    ]

    service.consorcio_repository.es_miembro.return_value = True
    service.consorcio_repository.es_administrador.return_value = False

    service.ingreso_repository.listar_por_consorcio.return_value = ingresos

    return service, usuario, ingresos


# =========================
# CP-ING-01
# ADMINISTRADOR
# =========================

def test_ingresos_administrador(escenario):
    service, usuario, ingresos = escenario

    service.consorcio_repository.es_administrador.return_value = True

    resultado = service.listar(10, usuario)

    assert resultado.vista == "DETALLADA"
    assert resultado.total == Decimal("35000.00")
    assert len(resultado.movimientos) == 3
    assert resultado.movimientos[0].id == ingresos[0].id
    assert resultado.movimientos[0].concepto == ingresos[0].concepto
    assert resultado.resumen == []


# =========================
# CP-ING-02
# VECINO
# =========================

def test_ingresos_vecino(escenario):
    service, usuario, _ = escenario

    resultado = service.listar(10, usuario)

    assert resultado.vista == "AGRUPADA"
    assert resultado.total == Decimal("35000.00")
    assert resultado.movimientos == []
    assert len(resultado.resumen) == 2

    resumen = {
        ingreso.tipo: ingreso.monto
        for ingreso in resultado.resumen
    }

    assert resumen["EXPENSA"] == Decimal("15000.00")
    assert resumen["MANUAL"] == Decimal("20000.00")


# =========================
# CP-ING-03
# PRIVACIDAD
# =========================

def test_privacidad_ingresos_vecino(escenario):
    service, usuario, _ = escenario

    resultado = service.listar(10, usuario)
    respuesta = resultado.model_dump_json()

    assert resultado.movimientos == []

    assert "PB-A" not in respuesta
    assert "PB-B" not in respuesta
    assert "Alquiler de espacio común" not in respuesta
    assert "2026-11-29" not in respuesta
    assert "consorcio_id" not in respuesta

    for ingreso in resultado.resumen:
        assert set(ingreso.model_dump()) == {
            "tipo",
            "concepto",
            "monto"
        }


# =========================
# CP-ING-04
# USUARIO EXTERNO
# =========================

def test_ingresos_usuario_externo(escenario):
    service, usuario, _ = escenario

    service.consorcio_repository.es_miembro.return_value = False

    with pytest.raises(HTTPException) as error:
        service.listar(10, usuario)

    assert error.value.status_code == 403
    assert error.value.detail == "No pertenecés a este consorcio"

    service.ingreso_repository.listar_por_consorcio.assert_not_called()


# =========================
# CP-ING-05
# INTEGRIDAD ECONÓMICA
# =========================

def test_total_igual_entre_roles(escenario):
    service, usuario, _ = escenario

    resultado_vecino = service.listar(10, usuario)

    service.consorcio_repository.es_administrador.return_value = True

    resultado_admin = service.listar(10, usuario)

    assert resultado_admin.total == resultado_vecino.total

    assert resultado_vecino.total == sum(
        ingreso.monto
        for ingreso in resultado_vecino.resumen
    )


# =========================
# CP-ING-06
# CONSORCIO SIN INGRESOS
# =========================

@pytest.mark.parametrize("es_administrador", [True, False])
def test_consorcio_sin_ingresos(escenario, es_administrador):
    service, usuario, _ = escenario

    service.consorcio_repository.es_administrador.return_value = es_administrador
    service.ingreso_repository.listar_por_consorcio.return_value = []

    resultado = service.listar(10, usuario)

    assert resultado.total == Decimal("0.00")
    assert resultado.movimientos == []
    assert resultado.resumen == []

    assert resultado.vista == (
        "DETALLADA" if es_administrador else "AGRUPADA"
    )


# =========================
# CP-ING-07
# REGISTRAR INGRESO MANUAL
# =========================

def test_registrar_ingreso_administrador(escenario):
    service, usuario, _ = escenario

    service.consorcio_repository.es_administrador.return_value = True

    data = IngresoCreate(
        concepto="Alquiler de salón común",
        monto=Decimal("10000.00"),
        fecha=date(2026, 11, 29)
    )

    service.ingreso_repository.crear.return_value.id = 30
    resultado = service.crear(10, data, usuario)

    service.ingreso_repository.crear.assert_called_once_with(
        consorcio_id=10,
        concepto="Alquiler de salón común",
        monto=Decimal("10000.00"),
        fecha=date(2026, 11, 29),
        tipo="MANUAL",
        commit=False
    )

    assert resultado is service.ingreso_repository.crear.return_value


# =========================
# CP-ING-08
# REGISTRO NO AUTORIZADO
# =========================

def test_registrar_ingreso_vecino(escenario):
    service, usuario, _ = escenario

    data = IngresoCreate(
        concepto="Ingreso no autorizado",
        monto=Decimal("10000.00"),
        fecha=date(2026, 11, 29)
    )

    with pytest.raises(HTTPException) as error:
        service.crear(10, data, usuario)

    assert error.value.status_code == 403

    service.ingreso_repository.crear.assert_not_called()
