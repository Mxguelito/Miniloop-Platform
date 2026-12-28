from datetime import date
from decimal import Decimal
from unittest.mock import MagicMock, patch

import pytest
from fastapi import HTTPException

from services.resumen_economico_service import (
    ResumenEconomicoService
)


# =========================
# FIXTURE
# =========================

@pytest.fixture
def escenario():

    db = MagicMock()

    service = ResumenEconomicoService(db)

    service.consorcio_repository = MagicMock()
    service.ingreso_repository = MagicMock()
    service.gasto_repository = MagicMock()
    service.expensa_repository = MagicMock()

    usuario = MagicMock()
    usuario.id = 1

    service.consorcio_repository.es_miembro.return_value = True

    service.ingreso_repository.obtener_total.return_value = (
        Decimal("216500.00")
    )

    service.gasto_repository.obtener_total.return_value = (
        Decimal("40000.00")
    )

    ingresos = {
        (2026, 9): Decimal("180000.00"),
        (2026, 11): Decimal("36500.00")
    }

    gastos = {
        (2026, 9): Decimal("15000.00"),
        (2026, 11): Decimal("25000.00")
    }

    service.ingreso_repository.obtener_total_por_periodo.side_effect = (
        lambda consorcio_id, mes, anio:
        ingresos.get((anio, mes), Decimal("0.00"))
    )

    service.gasto_repository.obtener_total_por_periodo.side_effect = (
        lambda consorcio_id, mes, anio:
        gastos.get((anio, mes), Decimal("0.00"))
    )

    expensas = [
        MagicMock(
            unidad_id=1,
            monto=Decimal("6500.00"),
            estado="PAGADA"
        ),
        MagicMock(
            unidad_id=2,
            monto=Decimal("8500.00"),
            estado="PENDIENTE"
        ),
        MagicMock(
            unidad_id=3,
            monto=Decimal("10000.00"),
            estado="PENDIENTE"
        )
    ]

    service.expensa_repository.listar_por_consorcio_periodo.return_value = (
        expensas
    )

    return service, usuario, expensas


# =========================
# CP-RES-01
# SALDO ACUMULADO
# =========================

def test_resumen_economico_acumulado(escenario):

    service, usuario, _ = escenario

    resultado = service.obtener(
        10, usuario, 11, 2026
    )

    assert resultado.total_ingresos == Decimal("216500.00")
    assert resultado.total_gastos == Decimal("40000.00")
    assert resultado.saldo == Decimal("176500.00")


# =========================
# CP-RES-02
# RECAUDACIÓN PARCIAL
# =========================

def test_recaudacion_parcial(escenario):

    service, usuario, _ = escenario

    resultado = service.obtener(
        10, usuario, 11, 2026
    )

    recaudacion = resultado.recaudacion

    assert recaudacion is not None

    assert recaudacion.mes == 11
    assert recaudacion.anio == 2026

    assert recaudacion.total_liquidado == Decimal("25000.00")
    assert recaudacion.total_recaudado == Decimal("6500.00")
    assert recaudacion.total_pendiente == Decimal("18500.00")

    assert recaudacion.porcentaje_recaudado == Decimal("26.00")

    assert recaudacion.unidades_totales == 3
    assert recaudacion.unidades_pagadas == 1
    assert recaudacion.unidades_pendientes == 2

    service.expensa_repository.listar_por_consorcio_periodo.assert_called_once_with(
        10, 11, 2026
    )


# =========================
# CP-RES-03
# RECAUDACIÓN COMPLETA
# =========================

def test_recaudacion_completa(escenario):

    service, usuario, expensas = escenario

    for expensa in expensas:
        expensa.estado = "PAGADA"

    resultado = service.obtener(
        10, usuario, 11, 2026
    )

    recaudacion = resultado.recaudacion

    assert recaudacion is not None

    assert recaudacion.total_recaudado == Decimal("25000.00")
    assert recaudacion.total_pendiente == Decimal("0.00")

    assert recaudacion.porcentaje_recaudado == Decimal("100.00")

    assert recaudacion.unidades_pagadas == 3
    assert recaudacion.unidades_pendientes == 0


# =========================
# CP-RES-04
# SIN PAGOS REGISTRADOS
# =========================

def test_recaudacion_sin_pagos(escenario):

    service, usuario, expensas = escenario

    for expensa in expensas:
        expensa.estado = "PENDIENTE"

    resultado = service.obtener(
        10, usuario, 11, 2026
    )

    recaudacion = resultado.recaudacion

    assert recaudacion is not None

    assert recaudacion.total_recaudado == Decimal("0.00")
    assert recaudacion.total_pendiente == Decimal("25000.00")

    assert recaudacion.porcentaje_recaudado == Decimal("0.00")

    assert recaudacion.unidades_pagadas == 0
    assert recaudacion.unidades_pendientes == 3


# =========================
# CP-RES-05
# PERÍODO SIN EXPENSAS
# =========================

def test_periodo_sin_expensas(escenario):

    service, usuario, _ = escenario

    service.expensa_repository.listar_por_consorcio_periodo.return_value = []

    resultado = service.obtener(
        10, usuario, 10, 2026
    )

    recaudacion = resultado.recaudacion

    assert recaudacion is not None

    assert recaudacion.total_liquidado == Decimal("0.00")
    assert recaudacion.total_recaudado == Decimal("0.00")
    assert recaudacion.total_pendiente == Decimal("0.00")

    assert recaudacion.porcentaje_recaudado == Decimal("0.00")

    assert recaudacion.unidades_totales == 0
    assert recaudacion.unidades_pagadas == 0
    assert recaudacion.unidades_pendientes == 0


# =========================
# CP-RES-06
# HISTORIAL DE SEIS MESES
# =========================

def test_historial_economico(escenario):

    service, usuario, _ = escenario

    with patch(
        "services.resumen_economico_service.date"
    ) as fecha:

        fecha.today.return_value = date(2026, 11, 30)

        resultado = service.obtener(
            10, usuario, 11, 2026
        )

    historial = resultado.historial

    assert len(historial) == 6

    assert [periodo.mes for periodo in historial] == [
        6, 7, 8, 9, 10, 11
    ]

    septiembre = historial[3]
    noviembre = historial[5]

    assert septiembre.ingresos == Decimal("180000.00")
    assert septiembre.gastos == Decimal("15000.00")
    assert septiembre.resultado == Decimal("165000.00")

    assert noviembre.ingresos == Decimal("36500.00")
    assert noviembre.gastos == Decimal("25000.00")
    assert noviembre.resultado == Decimal("11500.00")


# =========================
# CP-RES-07
# CAMBIO DE AÑO
# =========================

def test_historial_cambio_de_anio(escenario):

    service, usuario, _ = escenario

    with patch(
        "services.resumen_economico_service.date"
    ) as fecha:

        fecha.today.return_value = date(2027, 1, 15)

        resultado = service.obtener(
            10, usuario
        )

    periodos = [
        (periodo.anio, periodo.mes)
        for periodo in resultado.historial
    ]

    assert periodos == [
        (2026, 8),
        (2026, 9),
        (2026, 10),
        (2026, 11),
        (2026, 12),
        (2027, 1)
    ]

    assert resultado.recaudacion is not None
    assert resultado.recaudacion.mes == 1
    assert resultado.recaudacion.anio == 2027


# =========================
# CP-RES-08
# HISTORIAL SIN MOVIMIENTOS
# =========================

def test_historial_sin_movimientos(escenario):

    service, usuario, _ = escenario

    service.ingreso_repository.obtener_total_por_periodo.side_effect = None
    service.gasto_repository.obtener_total_por_periodo.side_effect = None

    service.ingreso_repository.obtener_total_por_periodo.return_value = (
        Decimal("0.00")
    )

    service.gasto_repository.obtener_total_por_periodo.return_value = (
        Decimal("0.00")
    )

    resultado = service.obtener(
        10, usuario, 11, 2026
    )

    assert len(resultado.historial) == 6

    for periodo in resultado.historial:

        assert periodo.ingresos == Decimal("0.00")
        assert periodo.gastos == Decimal("0.00")
        assert periodo.resultado == Decimal("0.00")


# =========================
# CP-RES-09
# PRIVACIDAD ECONÓMICA
# =========================

def test_privacidad_resumen_economico(escenario):

    service, usuario, _ = escenario

    resultado = service.obtener(
        10, usuario, 11, 2026
    )

    respuesta = resultado.model_dump()

    assert set(respuesta) == {
        "total_ingresos",
        "total_gastos",
        "saldo",
        "recaudacion",
        "historial"
    }

    assert set(respuesta["recaudacion"]) == {
        "mes",
        "anio",
        "total_liquidado",
        "total_recaudado",
        "total_pendiente",
        "porcentaje_recaudado",
        "unidades_totales",
        "unidades_pagadas",
        "unidades_pendientes"
    }

    for periodo in respuesta["historial"]:

        assert set(periodo) == {
            "mes",
            "anio",
            "ingresos",
            "gastos",
            "resultado"
        }


# =========================
# CP-RES-10
# USUARIO EXTERNO
# =========================

def test_resumen_usuario_externo(escenario):

    service, usuario, _ = escenario

    service.consorcio_repository.es_miembro.return_value = False

    with pytest.raises(HTTPException) as error:

        service.obtener(
            10, usuario, 11, 2026
        )

    assert error.value.status_code == 403

    service.ingreso_repository.obtener_total.assert_not_called()
    service.gasto_repository.obtener_total.assert_not_called()

    service.expensa_repository.listar_por_consorcio_periodo.assert_not_called()


# =========================
# CP-RES-11
# PERÍODO INVÁLIDO
# =========================

@pytest.mark.parametrize(
    "mes, anio",
    [
        (0, 2026),
        (13, 2026),
        (11, 0),
        (11, 10000)
    ]
)
def test_periodo_invalido(escenario, mes, anio):

    service, usuario, _ = escenario

    with pytest.raises(HTTPException) as error:

        service.obtener(
            10, usuario, mes, anio
        )

    assert error.value.status_code == 422


# =========================
# CP-RES-12
# UNIDADES CON VARIAS EXPENSAS
# =========================

def test_unidad_con_varias_expensas(escenario):

    service, usuario, expensas = escenario

    expensas.append(
        MagicMock(
            unidad_id=1,
            monto=Decimal("2000.00"),
            estado="PENDIENTE"
        )
    )

    resultado = service.obtener(
        10, usuario, 11, 2026
    )

    recaudacion = resultado.recaudacion

    assert recaudacion is not None

    assert recaudacion.unidades_totales == 3
    assert recaudacion.unidades_pagadas == 0
    assert recaudacion.unidades_pendientes == 3

    assert recaudacion.total_liquidado == Decimal("27000.00")
    assert recaudacion.total_recaudado == Decimal("6500.00")
    assert recaudacion.total_pendiente == Decimal("20500.00")

def test_pulso_portada_omite_historial_sin_cambiar_totales(escenario):
    service, usuario, _ = escenario
    resumen = service.obtener(10, usuario, 11, 2026, incluir_historial=False)
    assert resumen.total_ingresos == Decimal("216500.00")
    assert resumen.total_gastos == Decimal("40000.00")
    assert resumen.saldo == Decimal("176500.00")
    assert resumen.recaudacion.total_recaudado == Decimal("6500.00")
    assert resumen.historial == []
    service.ingreso_repository.obtener_total_por_periodo.assert_not_called()
    service.gasto_repository.obtener_total_por_periodo.assert_not_called()


def test_pulso_portada_conserva_control_de_acceso(escenario):
    service, usuario, _ = escenario
    service.consorcio_repository.es_miembro.return_value = False
    with pytest.raises(HTTPException) as exc:
        service.obtener(10, usuario, 11, 2026, incluir_historial=False)
    assert exc.value.status_code == 403
    service.ingreso_repository.obtener_total.assert_not_called()

    service.consorcio_repository.es_miembro.return_value = True
    service.suscripcion_service = MagicMock()
    service.suscripcion_service.validar_acceso.side_effect = HTTPException(403, "Sin suscripción")
    with pytest.raises(HTTPException) as exc:
        service.obtener(10, usuario, 11, 2026, incluir_historial=False)
    assert exc.value.status_code == 403
    service.ingreso_repository.obtener_total.assert_not_called()


def test_respuesta_pulso_sin_cache_y_parametro_opcional(escenario):
    from fastapi import FastAPI
    from fastapi.testclient import TestClient
    from controllers.resumen_economico_controller import router
    from database import get_db
    from dependencies.auth_dependency import get_current_user

    service, usuario, _ = escenario
    app = FastAPI()
    app.include_router(router)
    app.dependency_overrides[get_db] = lambda: MagicMock()
    app.dependency_overrides[get_current_user] = lambda: usuario
    with patch("controllers.resumen_economico_controller.ResumenEconomicoService", return_value=service):
        with TestClient(app) as client:
            preview = client.get("/consorcios/10/resumen-economico?mes=11&anio=2026&incluir_historial=false")
            assert preview.status_code == 200
            assert preview.headers["Cache-Control"] == "private, no-store"
            assert preview.json()["historial"] == []
            assert preview.json()["saldo"] == "176500.00"
            detalle = client.get("/consorcios/10/resumen-economico?mes=11&anio=2026")
            assert detalle.status_code == 200
            assert len(detalle.json()["historial"]) == 6
            assert detalle.json()["saldo"] == preview.json()["saldo"]
