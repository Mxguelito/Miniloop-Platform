from datetime import datetime, timezone
from types import SimpleNamespace
from unittest.mock import MagicMock, patch

import pytest
from fastapi import HTTPException

from services.suscripcion_service import SuscripcionService


@pytest.fixture
def demo():
    db = MagicMock()
    service = SuscripcionService(db)
    service.repository = MagicMock()
    service.consorcio_repository = MagicMock()
    service.consorcio_repository.es_administrador.return_value = True
    suscripcion = SimpleNamespace(
        estado="PENDIENTE", mercado_pago_id=None, plan_id=1,
        consorcio_id=10, renovacion_automatica=True,
        fecha_inicio=None, fecha_vencimiento=None,
    )
    service.repository.obtener_ultima.return_value = suscripcion
    db.get.return_value = SimpleNamespace(activo=True)
    service.consultar = MagicMock()
    with patch("services.suscripcion_service.obtener_configuracion") as config:
        config.return_value.enable_payment_simulation = True
        yield service, db, suscripcion, SimpleNamespace(id=1), config


def test_simular_pago_activa_sin_cobro(demo):
    service, db, suscripcion, usuario, _ = demo
    consorcio = SimpleNamespace(estado="PENDIENTE_PAGO")
    with patch("services.cobro_suscripcion_service.ConsorcioRepository") as repo, patch(
        "services.cobro_suscripcion_service.MercadoPagoClient"
    ) as cliente, patch("services.cobro_suscripcion_service.CobroSuscripcionRepository") as cobros:
        repo.return_value.buscar_por_id.return_value = consorcio
        service.simular_pago(10, usuario)
        cliente.assert_not_called()
        cobros.return_value.crear.assert_not_called()
    assert suscripcion.estado == "ACTIVA"
    assert consorcio.estado == "ACTIVO"
    assert suscripcion.renovacion_automatica is False
    assert suscripcion.fecha_inicio <= datetime.now(timezone.utc)
    assert 28 <= (suscripcion.fecha_vencimiento - suscripcion.fecha_inicio).days <= 31
    db.commit.assert_called_once()


@pytest.mark.parametrize("motivo, codigo", [
    ("deshabilitada", 404),
    ("sin_permisos", 403),
    ("activa", 409),
    ("vinculada", 409),
    ("plan_inactivo", 409),
])
def test_bloquear_simulacion(demo, motivo, codigo):
    service, db, suscripcion, usuario, config = demo
    if motivo == "deshabilitada":
        config.return_value.enable_payment_simulation = False
    elif motivo == "sin_permisos":
        service.consorcio_repository.es_administrador.return_value = False
    elif motivo == "activa":
        suscripcion.estado = "ACTIVA"
    elif motivo == "vinculada":
        suscripcion.mercado_pago_id = "mp-test"
    elif motivo == "plan_inactivo":
        db.get.return_value.activo = False
    with pytest.raises(HTTPException) as error:
        service.simular_pago(10, usuario)
    assert error.value.status_code == codigo
    db.commit.assert_not_called()
    assert suscripcion.fecha_inicio is None
