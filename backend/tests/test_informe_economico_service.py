from datetime import date
from decimal import Decimal
from unittest.mock import MagicMock

import pytest
from fastapi import HTTPException

from services.informe_economico_service import (
    InformeEconomicoService
)


# =========================
# FIXTURE
# =========================

@pytest.fixture
def escenario():

    db = MagicMock()

    service = InformeEconomicoService(db)

    service.resumen_service = MagicMock()
    service.ingreso_repository = MagicMock()
    service.gasto_repository = MagicMock()

    usuario = MagicMock()
    usuario.id = 1

    consorcio = MagicMock()
    consorcio.nombre = "Manzana5 Consorcio3"

    db.get.return_value = consorcio

    resumen = MagicMock()

    resumen.total_ingresos = Decimal("216500.00")
    resumen.total_gastos = Decimal("40000.00")
    resumen.saldo = Decimal("176500.00")

    recaudacion = MagicMock()

    recaudacion.total_liquidado = Decimal("25000.00")
    recaudacion.total_recaudado = Decimal("6500.00")
    recaudacion.total_pendiente = Decimal("18500.00")

    recaudacion.porcentaje_recaudado = Decimal("26.00")

    recaudacion.unidades_totales = 3
    recaudacion.unidades_pagadas = 1
    recaudacion.unidades_pendientes = 2

    resumen.recaudacion = recaudacion

    service.resumen_service.obtener.return_value = (
        resumen
    )

    service.ingreso_repository.obtener_total_por_periodo.return_value = (
        Decimal("36500.00")
    )

    service.gasto_repository.obtener_total_por_periodo.return_value = (
        Decimal("25000.00")
    )

    gasto = MagicMock()

    gasto.concepto = "Mantenimiento de iluminación"
    gasto.fecha = date(2026, 11, 29)
    gasto.monto = Decimal("25000.00")

    service.gasto_repository.listar_por_consorcio.return_value = [
        gasto
    ]

    return service, usuario, db


# =========================
# CP-IE-01
# GENERAR PDF
# =========================

def test_generar_informe_pdf(escenario):

    service, usuario, _ = escenario

    resultado = service.generar(
        10,
        usuario,
        11,
        2026
    )

    assert isinstance(resultado, bytes)

    assert resultado.startswith(b"%PDF-")

    assert resultado.rstrip().endswith(b"%%EOF")

    assert len(resultado) > 1000


# =========================
# CP-IE-02
# VALIDAR PERMISOS
# =========================

def test_informe_valida_permisos(escenario):

    service, usuario, _ = escenario

    service.generar(
        10,
        usuario,
        11,
        2026
    )

    service.resumen_service.obtener.assert_called_once_with(
        consorcio_id=10,
        usuario=usuario,
        mes=11,
        anio=2026
    )


# =========================
# CP-IE-03
# USUARIO EXTERNO
# =========================

def test_usuario_externo_no_descarga(escenario):

    service, usuario, db = escenario

    service.resumen_service.obtener.side_effect = (
        HTTPException(
            status_code=403,
            detail="Sin permisos"
        )
    )

    with pytest.raises(HTTPException) as error:

        service.generar(
            10,
            usuario,
            11,
            2026
        )

    assert error.value.status_code == 403

    db.get.assert_not_called()

    service.gasto_repository.listar_por_consorcio.assert_not_called()

    service.ingreso_repository.obtener_total_por_periodo.assert_not_called()


# =========================
# CP-IE-04
# PERÍODO SIN GASTOS
# =========================

def test_informe_sin_gastos(escenario):

    service, usuario, _ = escenario

    service.gasto_repository.listar_por_consorcio.return_value = []

    service.gasto_repository.obtener_total_por_periodo.return_value = (
        Decimal("0.00")
    )

    resultado = service.generar(
        10,
        usuario,
        10,
        2026
    )

    assert resultado.startswith(b"%PDF-")


# =========================
# CP-IE-05
# CONSULTAR PERÍODO CORRECTO
# =========================

def test_informe_periodo_correcto(escenario):

    service, usuario, _ = escenario

    service.generar(
        10,
        usuario,
        9,
        2026
    )

    service.ingreso_repository.obtener_total_por_periodo.assert_called_once_with(
        10,
        9,
        2026
    )

    service.gasto_repository.obtener_total_por_periodo.assert_called_once_with(
        10,
        9,
        2026
    )


# =========================
# CP-IE-06
# FORMATO MONETARIO ARGENTINO
# =========================

@pytest.mark.parametrize(
    "monto, esperado",
    [
        (
            Decimal("216500.00"),
            "$ 216.500,00"
        ),
        (
            Decimal("0.00"),
            "$ 0,00"
        ),
        (
            Decimal("1500.75"),
            "$ 1.500,75"
        ),
        (
            Decimal("-2500.00"),
            "$ -2.500,00"
        )
    ]
)
def test_formato_moneda(monto, esperado):

    assert (
        InformeEconomicoService._moneda(monto)
        == esperado
    )


# =========================
# CP-IE-07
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
def test_periodo_invalido(
    escenario,
    mes,
    anio
):

    service, usuario, db = escenario

    service.resumen_service.obtener.side_effect = (
        HTTPException(
            status_code=422,
            detail="Período inválido"
        )
    )

    with pytest.raises(HTTPException) as error:

        service.generar(
            10,
            usuario,
            mes,
            anio
        )

    assert error.value.status_code == 422

    db.get.assert_not_called()


# =========================
# CP-IE-08
# CARACTERES ESPECIALES
# =========================

def test_informe_caracteres_especiales(escenario):

    service, usuario, db = escenario

    db.get.return_value.nombre = (
        "Consorcio A & B <Central>"
    )

    gasto = MagicMock()

    gasto.concepto = "Reparación <eléctrica> & limpieza"
    gasto.fecha = date(2026, 11, 29)
    gasto.monto = Decimal("25000.00")

    service.gasto_repository.listar_por_consorcio.return_value = [
        gasto
    ]

    resultado = service.generar(
        10,
        usuario,
        11,
        2026
    )

    assert resultado.startswith(b"%PDF-")