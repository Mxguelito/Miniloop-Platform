from datetime import datetime, timezone
from decimal import Decimal
from unittest.mock import MagicMock

import pytest
from fastapi import HTTPException

from types import SimpleNamespace
from services.suscripcion_service import SuscripcionService


@pytest.fixture
def escenario():
    db = MagicMock()
    usuario = MagicMock()
    usuario.id = 1

    service = SuscripcionService(db)

    service.consorcio_repository = MagicMock()
    service.cobro_repository = MagicMock()

    service.consorcio_repository.es_administrador.return_value = True

    return service, usuario


# =========================
# HISTORIAL CON COBROS
# =========================

def test_listar_cobros_con_resultados(escenario):
    service, usuario = escenario

    fecha = datetime(
        2026, 12, 12, 14, 0,
        tzinfo=timezone.utc,
    )

    cobro = SimpleNamespace(
    id=1,
    suscripcion_id=4,
    monto=Decimal("120000.00"),
    moneda="ARS",
    fecha_aprobacion=fecha,
)

    service.cobro_repository.listar_por_consorcio.return_value = [
        cobro
    ]

    resultado = service.listar_cobros(4, usuario)

    assert len(resultado) == 1
    assert resultado[0].id == 1
    assert resultado[0].monto == Decimal("120000.00")
    assert resultado[0].moneda == "ARS"
    assert resultado[0].fecha_aprobacion == fecha

    service.consorcio_repository.es_administrador.assert_called_once_with(
        4, usuario.id
    )

    service.cobro_repository.listar_por_consorcio.assert_called_once_with(
        4
    )


# =========================
# HISTORIAL VACIO
# =========================

def test_listar_cobros_sin_resultados(escenario):
    service, usuario = escenario

    service.cobro_repository.listar_por_consorcio.return_value = []

    resultado = service.listar_cobros(4, usuario)

    assert resultado == []


# =========================
# USUARIO SIN PERMISOS
# =========================

def test_listar_cobros_sin_permisos(escenario):
    service, usuario = escenario

    service.consorcio_repository.es_administrador.return_value = False

    with pytest.raises(HTTPException) as error:
        service.listar_cobros(4, usuario)

    assert error.value.status_code == 403

    service.cobro_repository.listar_por_consorcio.assert_not_called()


# =========================
# CONSULTA POR CONSORCIO
# =========================

def test_listar_cobros_consorcio_correcto(escenario):
    service, usuario = escenario

    service.cobro_repository.listar_por_consorcio.return_value = []

    service.listar_cobros(8, usuario)

    service.consorcio_repository.es_administrador.assert_called_once_with(
        8, usuario.id
    )

    service.cobro_repository.listar_por_consorcio.assert_called_once_with(
        8
    )