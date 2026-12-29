from importlib import import_module
from pkgutil import iter_modules
from datetime import date
from decimal import Decimal
from unittest.mock import MagicMock

import pytest

from fastapi import HTTPException
from pydantic import ValidationError

import models

# Registrar los modelos antes de inicializar las relaciones de SQLAlchemy.
for modulo in iter_modules(models.__path__):
    import_module(f"models.{modulo.name}")

from repositories.gasto_repository import GastoRepository

from services.gasto_service import GastoService
from schemas.gasto import GastoCreate, GastoResponse


# =========================
# FIXTURE
# =========================

@pytest.fixture
def escenario():

    db = MagicMock()

    service = GastoService(db)

    service.gasto_repository = MagicMock()
    service.consorcio_repository = MagicMock()
    service.comprobante_repository = MagicMock()

    usuario = MagicMock()
    usuario.id = 1

    gasto = MagicMock()
    gasto.id = 50
    gasto.consorcio_id = 10
    gasto.concepto = "Mantenimiento"
    gasto.monto = Decimal("25000.00")
    gasto.fecha = date(2026, 11, 29)

    service.consorcio_repository.es_administrador.return_value = True

    service.consorcio_repository.es_miembro.return_value = True

    service.gasto_repository.crear.return_value = gasto

    service.gasto_repository.listar_por_consorcio.return_value = [
        gasto
    ]

    service.comprobante_repository.listar_gastos_con_comprobante.return_value = set()

    return service, usuario, gasto


# =========================
# CP-GAS-01
# ADMINISTRADOR REGISTRA GASTO
# =========================

def test_administrador_registra_gasto(escenario):

    service, usuario, gasto = escenario

    data = GastoCreate(
        concepto="Mantenimiento",
        monto=Decimal("25000.00"),
        fecha=date(2026, 11, 29)
    )

    resultado = service.crear(
        10,
        data,
        usuario
    )

    assert resultado == gasto

    service.gasto_repository.crear.assert_called_once_with(
        consorcio_id=10,
        concepto="Mantenimiento",
        monto=Decimal("25000.00"),
        fecha=date(2026, 11, 29),
        commit=False
    )


# =========================
# CP-GAS-02
# VECINO NO REGISTRA GASTOS
# =========================

def test_vecino_no_registra_gasto(escenario):

    service, usuario, _ = escenario

    service.consorcio_repository.es_administrador.return_value = False

    data = GastoCreate(
        concepto="Mantenimiento",
        monto=Decimal("25000.00"),
        fecha=date(2026, 11, 29)
    )

    with pytest.raises(HTTPException) as error:

        service.crear(
            10,
            data,
            usuario
        )

    assert error.value.status_code == 403

    service.gasto_repository.crear.assert_not_called()


# =========================
# CP-GAS-03
# NO REGISTRAR EN CONSORCIO AJENO
# =========================

def test_no_registrar_gasto_en_consorcio_ajeno(escenario):

    service, usuario, _ = escenario

    service.consorcio_repository.es_administrador.return_value = False

    data = GastoCreate(
        concepto="Limpieza",
        monto=Decimal("15000.00"),
        fecha=date(2026, 11, 29)
    )

    with pytest.raises(HTTPException) as error:

        service.crear(
            999,
            data,
            usuario
        )

    assert error.value.status_code == 403

    service.consorcio_repository.es_administrador.assert_called_once_with(
        999,
        usuario.id
    )

    service.gasto_repository.crear.assert_not_called()


# =========================
# CP-GAS-04
# LIMPIAR CONCEPTO
# =========================

def test_limpiar_concepto(escenario):

    service, usuario, _ = escenario

    data = GastoCreate(
        concepto="   Mantenimiento   ",
        monto=Decimal("25000.00"),
        fecha=date(2026, 11, 29)
    )

    service.crear(
        10,
        data,
        usuario
    )

    service.gasto_repository.crear.assert_called_once_with(
        consorcio_id=10,
        concepto="Mantenimiento",
        monto=Decimal("25000.00"),
        fecha=date(2026, 11, 29),
        commit=False
    )


# =========================
# CP-GAS-05
# PRECISION MONETARIA
# =========================

def test_precision_monetaria(escenario):

    service, usuario, _ = escenario

    data = GastoCreate(
        concepto="Reparación",
        monto=Decimal("1500.75"),
        fecha=date(2026, 11, 29)
    )

    service.crear(
        10,
        data,
        usuario
    )

    service.gasto_repository.crear.assert_called_once_with(
        consorcio_id=10,
        concepto="Reparación",
        monto=Decimal("1500.75"),
        fecha=date(2026, 11, 29),
        commit=False
    )


# =========================
# CP-GAS-06
# MIEMBRO LISTA GASTOS
# =========================

def test_miembro_lista_gastos(escenario):

    service, usuario, gasto = escenario

    resultado = service.listar(
        10,
        usuario
    )

    assert len(resultado) == 1

    assert isinstance(
        resultado[0],
        GastoResponse
    )

    assert resultado[0].id == gasto.id
    assert resultado[0].concepto == gasto.concepto
    assert resultado[0].monto == gasto.monto
    assert resultado[0].fecha == gasto.fecha

    service.gasto_repository.listar_por_consorcio.assert_called_once_with(
        10
    )


# =========================
# CP-GAS-07
# EXTERNO NO LISTA GASTOS
# =========================

def test_externo_no_lista_gastos(escenario):

    service, usuario, _ = escenario

    service.consorcio_repository.es_miembro.return_value = False

    with pytest.raises(HTTPException) as error:

        service.listar(
            10,
            usuario
        )

    assert error.value.status_code == 403

    service.gasto_repository.listar_por_consorcio.assert_not_called()

    service.comprobante_repository.listar_gastos_con_comprobante.assert_not_called()


# =========================
# CP-GAS-08
# CONSORCIO SIN GASTOS
# =========================

def test_consorcio_sin_gastos(escenario):

    service, usuario, _ = escenario

    service.gasto_repository.listar_por_consorcio.return_value = []

    resultado = service.listar(
        10,
        usuario
    )

    assert resultado == []


# =========================
# CP-GAS-09
# GASTO SIN COMPROBANTE
# =========================

def test_gasto_sin_comprobante(escenario):

    service, usuario, _ = escenario

    resultado = service.listar(
        10,
        usuario
    )

    assert resultado[0].tiene_comprobante is False


# =========================
# CP-GAS-10
# GASTO CON COMPROBANTE
# =========================

def test_gasto_con_comprobante(escenario):

    service, usuario, gasto = escenario

    service.comprobante_repository.listar_gastos_con_comprobante.return_value = {
        gasto.id
    }

    resultado = service.listar(
        10,
        usuario
    )

    assert resultado[0].tiene_comprobante is True

    service.comprobante_repository.listar_gastos_con_comprobante.assert_called_once_with(
        10
    )


# =========================
# CP-GAS-11
# MULTIPLES GASTOS
# =========================

def test_multiples_gastos(escenario):

    service, usuario, gasto = escenario

    segundo_gasto = MagicMock()

    segundo_gasto.id = 51
    segundo_gasto.consorcio_id = 10
    segundo_gasto.concepto = "Limpieza"
    segundo_gasto.monto = Decimal("15000.00")
    segundo_gasto.fecha = date(2026, 11, 28)

    service.gasto_repository.listar_por_consorcio.return_value = [
        gasto,
        segundo_gasto
    ]

    service.comprobante_repository.listar_gastos_con_comprobante.return_value = {
        51
    }

    resultado = service.listar(
        10,
        usuario
    )

    assert len(resultado) == 2

    assert resultado[0].tiene_comprobante is False

    assert resultado[1].tiene_comprobante is True

    assert sum(
        item.monto
        for item in resultado
    ) == Decimal("40000.00")


# =========================
# CP-GAS-12
# MONTOS INVALIDOS
# =========================

@pytest.mark.parametrize(
    "monto",
    [
        Decimal("0"),
        Decimal("-1"),
        Decimal("-15000.00")
    ]
)
def test_monto_invalido(monto):

    with pytest.raises(ValidationError):

        GastoCreate(
            concepto="Mantenimiento",
            monto=monto,
            fecha=date(2026, 11, 29)
        )


# =========================
# CP-GAS-13
# CONCEPTOS INVALIDOS
# =========================

@pytest.mark.parametrize(
    "concepto",
    [
        "",
        "A" * 151
    ]
)
def test_concepto_invalido(concepto):

    with pytest.raises(ValidationError):

        GastoCreate(
            concepto=concepto,
            monto=Decimal("25000.00"),
            fecha=date(2026, 11, 29)
        )


# =========================
# CP-GAS-14
# FECHA INVALIDA
# =========================

def test_fecha_invalida():

    with pytest.raises(ValidationError):

        GastoCreate(
            concepto="Mantenimiento",
            monto=Decimal("25000.00"),
            fecha="2026-02-30"
        )

# =========================
# CP-GAS-15
# CONCEPTO SOLO ESPACIOS
# =========================

@pytest.mark.parametrize(
    "concepto",
    [
        " ",
        "     ",
        "\t\n"
    ]
)
def test_concepto_solo_espacios(concepto):

    with pytest.raises(ValidationError):

        GastoCreate(
            concepto=concepto,
            monto=Decimal("1500.00"),
            fecha=date(2026, 11, 29)
        )


# =========================
# CP-GAS-16
# NORMALIZAR CONCEPTO
# =========================

def test_normalizar_concepto():

    data = GastoCreate(
        concepto="   Limpieza   ",
        monto=Decimal("1500.00"),
        fecha=date(2026, 11, 29)
    )

    assert data.concepto == "Limpieza"


# =========================
# CP-GAS-17
# PRECISION MONETARIA INVALIDA
# =========================

@pytest.mark.parametrize(
    "monto",
    [
        Decimal("1500.753"),
        Decimal("0.001"),
        Decimal("10000000000.00")
    ]
)
def test_precision_monetaria_invalida(monto):

    with pytest.raises(ValidationError):

        GastoCreate(
            concepto="Mantenimiento",
            monto=monto,
            fecha=date(2026, 11, 29)
        )


# =========================
# CP-GAS-18
# MONTO MAXIMO PERMITIDO
# =========================

def test_monto_maximo_permitido():

    data = GastoCreate(
        concepto="Mantenimiento",
        monto=Decimal("9999999999.99"),
        fecha=date(2026, 11, 29)
    )

    assert data.monto == Decimal("9999999999.99")


# =========================
# CP-GAS-19
# TRANSACCION EXITOSA
# =========================

def test_repositorio_crea_gasto():

    db = MagicMock()

    repository = GastoRepository(db)

    resultado = repository.crear(
        consorcio_id=10,
        concepto="Limpieza",
        monto=Decimal("1500.00"),
        fecha=date(2026, 11, 29)
    )

    assert resultado.consorcio_id == 10
    assert resultado.concepto == "Limpieza"
    assert resultado.monto == Decimal("1500.00")

    db.add.assert_called_once_with(resultado)

    db.commit.assert_called_once()

    db.refresh.assert_called_once_with(resultado)

    db.rollback.assert_not_called()


# =========================
# CP-GAS-20
# ROLLBACK AL FALLAR COMMIT
# =========================

def test_repositorio_rollback_commit():

    db = MagicMock()

    repository = GastoRepository(db)

    db.commit.side_effect = RuntimeError(
        "Error de base de datos"
    )

    with pytest.raises(RuntimeError):

        repository.crear(
            consorcio_id=10,
            concepto="Limpieza",
            monto=Decimal("1500.00"),
            fecha=date(2026, 11, 29)
        )

    db.rollback.assert_called_once()

    db.refresh.assert_not_called()


# =========================
# CP-GAS-21
# ROLLBACK AL FALLAR ADD
# =========================

def test_repositorio_rollback_add():

    db = MagicMock()

    repository = GastoRepository(db)

    db.add.side_effect = RuntimeError(
        "Error al registrar gasto"
    )

    with pytest.raises(RuntimeError):

        repository.crear(
            consorcio_id=10,
            concepto="Limpieza",
            monto=Decimal("1500.00"),
            fecha=date(2026, 11, 29)
        )

    db.rollback.assert_called_once()

    db.commit.assert_not_called()

    db.refresh.assert_not_called()