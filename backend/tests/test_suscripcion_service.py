
from unittest.mock import MagicMock

import pytest
from fastapi import HTTPException

from models.plan import Plan
from services.suscripcion_service import SuscripcionService


# =========================
# FIXTURE
# =========================

@pytest.fixture
def escenario():

    db = MagicMock()

    service = SuscripcionService(db)

    service.repository = MagicMock()
    service.unidad_repository = MagicMock()

    suscripcion = MagicMock()
    suscripcion.consorcio_id = 10
    suscripcion.plan_id = 1
    suscripcion.estado = "ACTIVA"

    plan = MagicMock(spec=Plan)
    plan.id = 1
    plan.nombre = "Essential"
    plan.limite_unidades = 10

    service.repository.obtener_vigente.return_value = suscripcion

    service.unidad_repository.contar_por_consorcio.return_value = 0

    db.get.return_value = plan

    db.execute.return_value.scalar_one.return_value = 10

    return service, db, suscripcion, plan


# =========================
# SUSCRIPCION VIGENTE
# =========================

def test_permitir_acceso_con_suscripcion_vigente(escenario):

    service, _, suscripcion, _ = escenario

    resultado = service.validar_acceso(10)

    assert resultado == suscripcion

    service.repository.obtener_vigente.assert_called_once_with(10)


# =========================
# SIN SUSCRIPCION VIGENTE
# =========================

def test_bloquear_acceso_sin_suscripcion(escenario):

    service, _, _, _ = escenario

    service.repository.obtener_vigente.return_value = None

    with pytest.raises(HTTPException) as error:

        service.validar_acceso(10)

    assert error.value.status_code == 402


# =========================
# CAPACIDAD DISPONIBLE
# =========================

@pytest.mark.parametrize(
    "nombre, limite, cantidad",
    [
        ("Essential", 10, 9),
        ("Professional", 30, 29),
        ("Business", 60, 59),
    ]
)
def test_permitir_capacidad_disponible(
    escenario,
    nombre,
    limite,
    cantidad
):

    service, _, _, plan = escenario

    plan.nombre = nombre
    plan.limite_unidades = limite

    service.unidad_repository.contar_por_consorcio.return_value = cantidad

    service.validar_capacidad(10)

    service.unidad_repository.contar_por_consorcio.assert_called_once_with(10)


# =========================
# LIMITE ALCANZADO
# =========================

@pytest.mark.parametrize(
    "nombre, limite, cantidad",
    [
        ("Essential", 10, 10),
        ("Professional", 30, 30),
        ("Business", 60, 60),
    ]
)
def test_bloquear_limite_alcanzado(
    escenario,
    nombre,
    limite,
    cantidad
):

    service, _, _, plan = escenario

    plan.nombre = nombre
    plan.limite_unidades = limite

    service.unidad_repository.contar_por_consorcio.return_value = cantidad

    with pytest.raises(HTTPException) as error:

        service.validar_capacidad(10)

    assert error.value.status_code == 409

    assert nombre in error.value.detail
    assert str(limite) in error.value.detail


# =========================
# PLAN INEXISTENTE
# =========================

def test_bloquear_plan_inexistente(escenario):

    service, db, _, _ = escenario

    db.get.return_value = None

    with pytest.raises(HTTPException) as error:

        service.validar_capacidad(10)

    assert error.value.status_code == 409

    service.unidad_repository.contar_por_consorcio.assert_not_called()
