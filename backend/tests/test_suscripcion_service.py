
from types import SimpleNamespace
from unittest.mock import MagicMock, patch

import pytest
from fastapi import HTTPException

from models.plan import Plan
from services.suscripcion_service import SuscripcionService, contratacion_comercial_habilitada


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


    # =========================
# FIXTURE CHECKOUT
# =========================

@pytest.fixture
def escenario_checkout(escenario, monkeypatch):
    monkeypatch.setattr("services.suscripcion_service.contratacion_comercial_habilitada", lambda: True)

    service, db, suscripcion, plan = escenario

    usuario = SimpleNamespace(
        id=1,
        email="admin@example.com",
    )

    service.consorcio_repository = MagicMock()

    service.consorcio_repository.es_administrador.return_value = True

    service.repository.obtener_ultima.return_value = suscripcion

    service.repository.obtener_activa_vencida.return_value = None

    suscripcion.renovacion_automatica = True
    suscripcion.mercado_pago_id = None
    suscripcion.url_checkout = None

    plan.activo = True

    return service, db, suscripcion, plan, usuario



# =========================
# BLOQUEAR CONTRATACION VIGENTE
# =========================

def test_checkout_bloquear_suscripcion_activa(
    escenario_checkout,
):

    service, db, suscripcion, _, usuario = escenario_checkout

    suscripcion.estado = "ACTIVA"

    with pytest.raises(HTTPException) as error:

        service.iniciar_checkout(10, usuario)

    assert error.value.status_code == 409

    service.repository.crear_pendiente.assert_not_called()

    db.rollback.assert_called_once()


# =========================
# REUTILIZAR CHECKOUT
# =========================

def test_checkout_reutilizar_existente(
    escenario_checkout,
):

    service, db, suscripcion, _, usuario = escenario_checkout

    suscripcion.id = 1
    suscripcion.estado = "PENDIENTE"
    suscripcion.mercado_pago_id = "mp-123"
    suscripcion.url_checkout = (
        "https://www.mercadopago.com.ar/checkout"
    )

    with patch(
        "services.suscripcion_service.MercadoPagoClient"
    ) as cliente:

        resultado = service.iniciar_checkout(10, usuario)

    assert resultado["suscripcion_id"] == 1
    assert resultado["estado"] == "PENDIENTE"
    assert resultado["url_checkout"] == suscripcion.url_checkout

    cliente.assert_not_called()

    service.repository.crear_pendiente.assert_not_called()

    db.commit.assert_called_once()




# =========================
# RECONTRATAR SUSCRIPCION VENCIDA
# =========================

def test_checkout_recontratar_suscripcion_vencida(
    escenario_checkout,
):

    service, db, suscripcion, plan, usuario = escenario_checkout

    suscripcion.estado = "ACTIVA"
    suscripcion.renovacion_automatica = False

    service.repository.obtener_activa_vencida.return_value = (
        suscripcion
    )

    nueva = SimpleNamespace(
        id=2,
        consorcio_id=10,
        plan_id=1,
        estado="PENDIENTE",
        moneda="ARS",
        precio_contratado=120000,
        renovacion_automatica=True,
        referencia_externa=None,
        mercado_pago_id=None,
        url_checkout=None,
    )

    service.repository.crear_pendiente.return_value = nueva

    with patch(
        "services.suscripcion_service.MercadoPagoClient"
    ) as cliente, patch(
        "services.suscripcion_service.obtener_configuracion"
    ) as configuracion:

        configuracion.return_value.mercado_pago_back_url = (
            "https://miniloop.example.com"
        )

        cliente.return_value.crear_suscripcion.return_value = {
            "id": "mp-nueva-123",
            "status": "pending",
            "init_point": (
                "https://www.mercadopago.com.ar/checkout"
            ),
        }

        resultado = service.iniciar_checkout(10, usuario)

    assert suscripcion.estado == "VENCIDA"

    service.repository.crear_pendiente.assert_called_once_with(
        consorcio_id=10,
        plan=plan,
    )

    assert resultado["suscripcion_id"] == 2
    assert resultado["estado"] == "PENDIENTE"
    assert nueva.renovacion_automatica is True
    assert nueva.mercado_pago_id == "mp-nueva-123"

    db.commit.assert_called_once()


# =========================
# EVITAR CONTRATACION DUPLICADA
# =========================

def test_checkout_bloquear_vencida_con_renovacion(
    escenario_checkout,
):

    service, db, suscripcion, _, usuario = escenario_checkout

    suscripcion.estado = "ACTIVA"
    suscripcion.renovacion_automatica = True

    service.repository.obtener_activa_vencida.return_value = (
        suscripcion
    )

    with patch(
        "services.suscripcion_service.MercadoPagoClient"
    ) as cliente:

        with pytest.raises(HTTPException) as error:

            service.iniciar_checkout(10, usuario)

    assert error.value.status_code == 409
    assert suscripcion.estado == "ACTIVA"

    service.repository.crear_pendiente.assert_not_called()

    cliente.assert_not_called()

    db.rollback.assert_called_once()

def test_checkout_comercial_cerrado_antes_de_generar_o_reutilizar_enlaces(escenario_checkout, monkeypatch):
    service, db, suscripcion, _, usuario = escenario_checkout
    monkeypatch.setattr("services.suscripcion_service.contratacion_comercial_habilitada", contratacion_comercial_habilitada)
    suscripcion.estado = "PENDIENTE"
    suscripcion.mercado_pago_id = "mp-existente"
    suscripcion.url_checkout = "https://www.mercadopago.com.ar/checkout"
    with patch("services.suscripcion_service.MercadoPagoClient") as cliente:
        with pytest.raises(HTTPException) as error:
            service.iniciar_checkout(10, usuario)
        assert error.value.status_code == 409
        cliente.assert_not_called()
        db.execute.assert_not_called()
        service.repository.obtener_ultima.assert_not_called()
        service.repository.crear_pendiente.assert_not_called()
