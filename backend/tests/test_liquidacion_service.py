from decimal import Decimal
from datetime import date
from unittest.mock import MagicMock
from sqlalchemy.exc import IntegrityError

import pytest
from fastapi import HTTPException
from pydantic import ValidationError

from services.liquidacion_service import LiquidacionService
from schemas.liquidacion import LiquidacionCreate


# =========================
# FIXTURE
# =========================

@pytest.fixture
def escenario():

    db = MagicMock()

    service = LiquidacionService(db)

    service.consorcio_repository = MagicMock()
    service.unidad_repository = MagicMock()
    service.liquidacion_repository = MagicMock()
    service.expensa_repository = MagicMock()

    usuario = MagicMock()
    usuario.id = 1

    liquidacion = MagicMock()
    liquidacion.id = 50
    liquidacion.consorcio_id = 10
    liquidacion.mes = 11
    liquidacion.anio = 2026
    liquidacion.total_gastos = Decimal("25000.00")

    expensas = []

    for id_expensa, unidad_id, monto in [
        (1, 20, "6500.00"),
        (2, 21, "8500.00"),
        (3, 22, "10000.00")
    ]:

        expensa = MagicMock()

        expensa.id = id_expensa
        expensa.unidad_id = unidad_id
        expensa.monto = Decimal(monto)
        expensa.liquidacion_id = None
        expensa.estado = "PENDIENTE"
        expensa.fecha_pago = None

        expensas.append(expensa)

    service.consorcio_repository.es_administrador.return_value = True

    service.consorcio_repository.es_miembro.return_value = True

    service.consorcio_repository.obtener_unidad_usuario.return_value = 20

    service.liquidacion_repository.buscar_por_periodo.return_value = None

    service.liquidacion_repository.crear.return_value = liquidacion

    service.liquidacion_repository.buscar_por_id.return_value = liquidacion

    service.liquidacion_repository.listar_por_consorcio.return_value = [
        liquidacion
    ]

    service.expensa_repository.listar_por_consorcio_periodo.return_value = (
        expensas
    )

    service.expensa_repository.listar_por_liquidacion.return_value = (
        expensas
    )

    unidad = MagicMock()
    unidad.identificador = "1° A"

    service.unidad_repository.buscar_por_id.return_value = unidad

    return service, usuario, liquidacion, expensas


# =========================
# CP-LIQ-01
# GENERAR LIQUIDACION
# =========================

def test_generar_liquidacion(escenario):

    service, usuario, liquidacion, expensas = escenario

    data = LiquidacionCreate(
        mes=11,
        anio=2026
    )

    resultado = service.generar(
        10,
        data,
        usuario
    )

    assert resultado == liquidacion

    service.liquidacion_repository.crear.assert_called_once_with(
        consorcio_id=10,
        mes=11,
        anio=2026,
        total_gastos=Decimal("25000.00")
    )

    assert all(
        expensa.liquidacion_id == 50
        for expensa in expensas
    )

    service.db.commit.assert_called_once()

    service.db.refresh.assert_called_once_with(
        liquidacion
    )

    service.db.rollback.assert_not_called()


# =========================
# CP-LIQ-02
# VECINO NO GENERA LIQUIDACION
# =========================

def test_vecino_no_genera_liquidacion(escenario):

    service, usuario, _, _ = escenario

    service.consorcio_repository.es_administrador.return_value = False

    data = LiquidacionCreate(
        mes=11,
        anio=2026
    )

    with pytest.raises(HTTPException) as error:

        service.generar(
            10,
            data,
            usuario
        )

    assert error.value.status_code == 403

    service.liquidacion_repository.crear.assert_not_called()

    service.db.commit.assert_not_called()


# =========================
# CP-LIQ-03
# LIQUIDACION DUPLICADA
# =========================

def test_liquidacion_duplicada(escenario):

    service, usuario, liquidacion, _ = escenario

    service.liquidacion_repository.buscar_por_periodo.return_value = (
        liquidacion
    )

    data = LiquidacionCreate(
        mes=11,
        anio=2026
    )

    with pytest.raises(HTTPException) as error:

        service.generar(
            10,
            data,
            usuario
        )

    assert error.value.status_code == 409

    service.liquidacion_repository.crear.assert_not_called()

    service.db.commit.assert_not_called()


# =========================
# CP-LIQ-04
# PERIODO SIN EXPENSAS
# =========================

def test_periodo_sin_expensas(escenario):

    service, usuario, _, _ = escenario

    service.expensa_repository.listar_por_consorcio_periodo.return_value = []

    data = LiquidacionCreate(
        mes=11,
        anio=2026
    )

    with pytest.raises(HTTPException) as error:

        service.generar(
            10,
            data,
            usuario
        )

    assert error.value.status_code == 400

    service.liquidacion_repository.crear.assert_not_called()

    service.db.commit.assert_not_called()


# =========================
# CP-LIQ-05
# PRECISION MONETARIA
# =========================

def test_precision_monetaria(escenario):

    service, usuario, _, expensas = escenario

    expensas[0].monto = Decimal("100.10")
    expensas[1].monto = Decimal("200.20")
    expensas[2].monto = Decimal("300.30")

    data = LiquidacionCreate(
        mes=11,
        anio=2026
    )

    service.generar(
        10,
        data,
        usuario
    )

    service.liquidacion_repository.crear.assert_called_once_with(
        consorcio_id=10,
        mes=11,
        anio=2026,
        total_gastos=Decimal("600.60")
    )


# =========================
# CP-LIQ-06
# CONSULTAR PERIODO CORRECTO
# =========================

def test_consultar_periodo_correcto(escenario):

    service, usuario, _, _ = escenario

    data = LiquidacionCreate(
        mes=9,
        anio=2026
    )

    service.generar(
        10,
        data,
        usuario
    )

    service.liquidacion_repository.buscar_por_periodo.assert_called_once_with(
        10,
        9,
        2026
    )

    service.expensa_repository.listar_por_consorcio_periodo.assert_called_once_with(
        consorcio_id=10,
        mes=9,
        anio=2026
    )


# =========================
# CP-LIQ-07
# ROLLBACK AL FALLAR CREACION
# =========================

def test_rollback_al_fallar_creacion(escenario):

    service, usuario, _, expensas = escenario

    service.liquidacion_repository.crear.side_effect = (
        RuntimeError("Error al crear liquidacion")
    )

    data = LiquidacionCreate(
        mes=11,
        anio=2026
    )

    with pytest.raises(RuntimeError):

        service.generar(
            10,
            data,
            usuario
        )

    service.db.rollback.assert_called_once()

    service.db.commit.assert_not_called()

    assert all(
        expensa.liquidacion_id is None
        for expensa in expensas
    )


# =========================
# CP-LIQ-08
# ROLLBACK AL FALLAR COMMIT
# =========================

def test_rollback_al_fallar_commit(escenario):

    service, usuario, _, _ = escenario

    service.db.commit.side_effect = (
        RuntimeError("Error de base de datos")
    )

    data = LiquidacionCreate(
        mes=11,
        anio=2026
    )

    with pytest.raises(RuntimeError):

        service.generar(
            10,
            data,
            usuario
        )

    service.db.commit.assert_called_once()

    service.db.rollback.assert_called_once()

    service.db.refresh.assert_not_called()


# =========================
# CP-LIQ-09
# LISTAR LIQUIDACIONES
# =========================

def test_miembro_lista_liquidaciones(escenario):

    service, usuario, liquidacion, _ = escenario

    resultado = service.listar(
        10,
        usuario
    )

    assert resultado == [liquidacion]

    service.liquidacion_repository.listar_por_consorcio.assert_called_once_with(
        10
    )


# =========================
# CP-LIQ-10
# LISTADO VACIO
# =========================

def test_consorcio_sin_liquidaciones(escenario):

    service, usuario, _, _ = escenario

    service.liquidacion_repository.listar_por_consorcio.return_value = []

    resultado = service.listar(
        10,
        usuario
    )

    assert resultado == []


# =========================
# CP-LIQ-11
# EXTERNO NO LISTA
# =========================

def test_externo_no_lista_liquidaciones(escenario):

    service, usuario, _, _ = escenario

    service.consorcio_repository.es_miembro.return_value = False

    with pytest.raises(HTTPException) as error:

        service.listar(
            10,
            usuario
        )

    assert error.value.status_code == 403

    service.liquidacion_repository.listar_por_consorcio.assert_not_called()


# =========================
# CP-LIQ-12
# OBTENER DETALLE
# =========================

def test_obtener_detalle(escenario):

    service, usuario, liquidacion, expensas = escenario

    for expensa in expensas:
        expensa.liquidacion_id = 50

    expensas[0].estado = "PAGADA"
    expensas[0].fecha_pago = date(2026, 11, 29)

    resultado, detalle = service.obtener_detalle(
        10,
        50,
        usuario
    )

    assert resultado == liquidacion

    assert len(detalle) == 3

    assert detalle[0] == {
        "id": 1,
        "liquidacion_id": 50,
        "unidad_id": 20,
        "unidad_identificador": "1° A",
        "mes": 11,
        "anio": 2026,
        "monto": Decimal("6500.00"),
        "estado": "PAGADA",
        "fecha_pago": date(2026, 11, 29)
    }


# =========================
# CP-LIQ-13
# EXTERNO NO CONSULTA DETALLE
# =========================

def test_externo_no_consulta_detalle(escenario):

    service, usuario, _, _ = escenario

    service.consorcio_repository.es_miembro.return_value = False

    with pytest.raises(HTTPException) as error:

        service.obtener_detalle(
            10,
            50,
            usuario
        )

    assert error.value.status_code == 403

    service.liquidacion_repository.buscar_por_id.assert_not_called()


# =========================
# CP-LIQ-14
# LIQUIDACION INEXISTENTE
# =========================

def test_liquidacion_inexistente(escenario):

    service, usuario, _, _ = escenario

    service.liquidacion_repository.buscar_por_id.return_value = None

    with pytest.raises(HTTPException) as error:

        service.obtener_detalle(
            10,
            999,
            usuario
        )

    assert error.value.status_code == 404

    service.expensa_repository.listar_por_liquidacion.assert_not_called()


# =========================
# CP-LIQ-15
# LIQUIDACION DE OTRO CONSORCIO
# =========================

def test_liquidacion_de_otro_consorcio(escenario):

    service, usuario, liquidacion, _ = escenario

    liquidacion.consorcio_id = 999

    with pytest.raises(HTTPException) as error:

        service.obtener_detalle(
            10,
            50,
            usuario
        )

    assert error.value.status_code == 404

    service.expensa_repository.listar_por_liquidacion.assert_not_called()


# =========================
# CP-LIQ-16
# UNIDAD NO ENCONTRADA
# =========================

def test_detalle_unidad_no_encontrada(escenario):

    service, usuario, _, _ = escenario

    service.unidad_repository.buscar_por_id.return_value = None

    _, detalle = service.obtener_detalle(
        10,
        50,
        usuario
    )

    assert all(
        expensa["unidad_identificador"] == "Unidad"
        for expensa in detalle
    )


# =========================
# CP-LIQ-17
# PERIODO INVALIDO
# =========================

@pytest.mark.parametrize(
    "mes, anio",
    [
        (0, 2026),
        (13, 2026),
        (11, 1999)
    ]
)
def test_periodo_invalido(mes, anio):

    with pytest.raises(ValidationError):

        LiquidacionCreate(
            mes=mes,
            anio=anio
        )

        # =========================
# CP-LIQ-18
# ADMINISTRADOR VE TODAS LAS EXPENSAS
# =========================

def test_administrador_ve_todas_las_expensas(escenario):

    service, usuario, _, _ = escenario

    service.consorcio_repository.es_administrador.return_value = True

    _, detalle = service.obtener_detalle(
        10,
        50,
        usuario
    )

    assert len(detalle) == 3

    assert {
        expensa["unidad_id"]
        for expensa in detalle
    } == {20, 21, 22}

    service.consorcio_repository.obtener_unidad_usuario.assert_not_called()


# =========================
# CP-LIQ-19
# VECINO SOLO VE SU UNIDAD
# =========================

def test_vecino_solo_ve_su_unidad(escenario):

    service, usuario, liquidacion, _ = escenario

    service.consorcio_repository.es_administrador.return_value = False

    service.consorcio_repository.obtener_unidad_usuario.return_value = 20

    resultado, detalle = service.obtener_detalle(
        10,
        50,
        usuario
    )

    assert len(detalle) == 1

    assert detalle[0]["unidad_id"] == 20

    assert detalle[0]["monto"] == Decimal("6500.00")

    assert resultado.total_gastos == Decimal("25000.00")

    service.consorcio_repository.obtener_unidad_usuario.assert_called_once_with(
        10,
        usuario.id
    )


# =========================
# CP-LIQ-20
# VECINO SIN UNIDAD ASIGNADA
# =========================

def test_vecino_sin_unidad_asignada(escenario):

    service, usuario, liquidacion, _ = escenario

    service.consorcio_repository.es_administrador.return_value = False

    service.consorcio_repository.obtener_unidad_usuario.return_value = None

    resultado, detalle = service.obtener_detalle(
        10,
        50,
        usuario
    )

    assert resultado == liquidacion

    assert detalle == []


# =========================
# CP-LIQ-21
# VECINO SIN EXPENSAS PROPIAS
# =========================

def test_vecino_sin_expensas_propias(escenario):

    service, usuario, _, _ = escenario

    service.consorcio_repository.es_administrador.return_value = False

    service.consorcio_repository.obtener_unidad_usuario.return_value = 99

    _, detalle = service.obtener_detalle(
        10,
        50,
        usuario
    )

    assert detalle == []



# =========================
# CP-LIQ-22
# DUPLICADO CONCURRENTE
# =========================

def test_liquidacion_duplicada_concurrente(escenario):

    service, usuario, _, _ = escenario

    error_original = MagicMock()

    error_original.diag.constraint_name = (
        "uq_liquidacion_periodo"
    )

    service.liquidacion_repository.crear.side_effect = (
        IntegrityError(
            "INSERT",
            {},
            error_original
        )
    )

    data = LiquidacionCreate(
        mes=11,
        anio=2026
    )

    with pytest.raises(HTTPException) as error:

        service.generar(
            10,
            data,
            usuario
        )

    assert error.value.status_code == 409

    service.db.rollback.assert_called_once()

    service.db.commit.assert_not_called()

    service.db.refresh.assert_not_called()


# =========================
# CP-LIQ-23
# OTRO ERROR DE INTEGRIDAD
# =========================

def test_otro_error_integridad(escenario):

    service, usuario, _, _ = escenario

    error_original = MagicMock()

    error_original.diag.constraint_name = (
        "otra_restriccion"
    )

    service.liquidacion_repository.crear.side_effect = (
        IntegrityError(
            "INSERT",
            {},
            error_original
        )
    )

    data = LiquidacionCreate(
        mes=11,
        anio=2026
    )

    with pytest.raises(IntegrityError):

        service.generar(
            10,
            data,
            usuario
        )

    service.db.rollback.assert_called_once()

    service.db.commit.assert_not_called()


# =========================
# CP-LIQ-24
# CONFLICTO DURANTE COMMIT
# =========================

def test_conflicto_durante_commit(escenario):

    service, usuario, _, _ = escenario

    error_original = MagicMock()

    error_original.diag.constraint_name = (
        "uq_liquidacion_periodo"
    )

    service.db.commit.side_effect = (
        IntegrityError(
            "COMMIT",
            {},
            error_original
        )
    )

    data = LiquidacionCreate(
        mes=11,
        anio=2026
    )

    with pytest.raises(HTTPException) as error:

        service.generar(
            10,
            data,
            usuario
        )

    assert error.value.status_code == 409

    service.db.commit.assert_called_once()

    service.db.rollback.assert_called_once()

    service.db.refresh.assert_not_called()