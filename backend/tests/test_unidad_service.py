from decimal import Decimal
from unittest.mock import MagicMock

import pytest

from fastapi import HTTPException
from pydantic import ValidationError

from services.unidad_service import UnidadService
from schemas.unidad import UnidadCreate


# =========================
# FIXTURE
# =========================

@pytest.fixture
def escenario():

    db = MagicMock()

    service = UnidadService(db)

    service.unidad_repository = MagicMock()
    service.consorcio_repository = MagicMock()
    service.suscripcion_service = MagicMock()

    usuario = MagicMock()
    usuario.id = 1

    unidad = MagicMock()
    unidad.id = 20
    unidad.consorcio_id = 10
    unidad.identificador = "1° A"
    unidad.metros_cuadrados = Decimal("65.50")

    service.consorcio_repository.es_administrador.return_value = True

    service.consorcio_repository.es_miembro.return_value = True

    service.unidad_repository.crear.return_value = unidad

    service.unidad_repository.listar_por_consorcio.return_value = [
        unidad
    ]

    return service, usuario, unidad


# =========================
# CP-UNI-01
# CREAR UNIDAD
# =========================

def test_administrador_crea_unidad(escenario):

    service, usuario, unidad = escenario

    data = UnidadCreate(
        identificador="1° A",
        metros_cuadrados=Decimal("65.50")
    )

    resultado = service.crear(
        10,
        data,
        usuario
    )

    assert resultado == unidad

    service.consorcio_repository.es_administrador.assert_called_once_with(
        10,
        usuario.id
    )

    service.unidad_repository.crear.assert_called_once_with(
        consorcio_id=10,
        identificador="1° A",
        metros_cuadrados=Decimal("65.50")
    )


# =========================
# CP-UNI-02
# VECINO NO CREA UNIDADES
# =========================

def test_vecino_no_crea_unidad(escenario):

    service, usuario, _ = escenario

    service.consorcio_repository.es_administrador.return_value = False

    data = UnidadCreate(
        identificador="1° A"
    )

    with pytest.raises(HTTPException) as error:

        service.crear(
            10,
            data,
            usuario
        )

    assert error.value.status_code == 403

    service.unidad_repository.crear.assert_not_called()


# =========================
# CP-UNI-03
# UNIDAD SIN METROS CUADRADOS
# =========================

def test_crear_unidad_sin_superficie(escenario):

    service, usuario, unidad = escenario

    data = UnidadCreate(
        identificador="1° A"
    )

    resultado = service.crear(
        10,
        data,
        usuario
    )

    assert resultado == unidad

    service.unidad_repository.crear.assert_called_once_with(
        consorcio_id=10,
        identificador="1° A",
        metros_cuadrados=None
    )


# =========================
# CP-UNI-04
# LIMPIAR IDENTIFICADOR
# =========================

def test_limpiar_identificador(escenario):

    service, usuario, _ = escenario

    data = UnidadCreate(
        identificador="  1° A  "
    )

    service.crear(
        10,
        data,
        usuario
    )

    service.unidad_repository.crear.assert_called_once_with(
        consorcio_id=10,
        identificador="1° A",
        metros_cuadrados=None
    )


# =========================
# CP-UNI-05
# LISTAR UNIDADES
# =========================

def test_miembro_lista_unidades(escenario):

    service, usuario, unidad = escenario

    service.consorcio_repository.es_administrador.return_value = False

    resultado = service.listar(
        10,
        usuario
    )

    assert resultado == [unidad]

    service.consorcio_repository.es_miembro.assert_called_once_with(
        10,
        usuario.id
    )

    service.unidad_repository.listar_por_consorcio.assert_called_once_with(
        10
    )


# =========================
# CP-UNI-06
# CONSORCIO SIN UNIDADES
# =========================

def test_consorcio_sin_unidades(escenario):

    service, usuario, _ = escenario

    service.unidad_repository.listar_por_consorcio.return_value = []

    resultado = service.listar(
        10,
        usuario
    )

    assert resultado == []


# =========================
# CP-UNI-07
# USUARIO EXTERNO
# =========================

def test_externo_no_lista_unidades(escenario):

    service, usuario, _ = escenario

    service.consorcio_repository.es_miembro.return_value = False

    with pytest.raises(HTTPException) as error:

        service.listar(
            10,
            usuario
        )

    assert error.value.status_code == 403

    service.unidad_repository.listar_por_consorcio.assert_not_called()


# =========================
# CP-UNI-08
# CREAR EN CONSORCIO AJENO
# =========================

def test_no_crear_unidad_en_consorcio_ajeno(escenario):

    service, usuario, _ = escenario

    service.consorcio_repository.es_administrador.return_value = False

    data = UnidadCreate(
        identificador="2° B"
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

    service.unidad_repository.crear.assert_not_called()


# =========================
# CP-UNI-09
# IDENTIFICADOR INVALIDO
# =========================

@pytest.mark.parametrize(
    "identificador",
    [
        "",
        "A" * 51
    ]
)
def test_identificador_invalido(identificador):

    with pytest.raises(ValidationError):

        UnidadCreate(
            identificador=identificador
        )


# =========================
# CP-UNI-10
# SUPERFICIE INVALIDA
# =========================

@pytest.mark.parametrize(
    "superficie",
    [
        Decimal("0"),
        Decimal("-10"),
        Decimal("-0.01")
    ]
)
def test_superficie_invalida(superficie):

    with pytest.raises(ValidationError):

        UnidadCreate(
            identificador="1° A",
            metros_cuadrados=superficie
        )


# =========================
# CP-UNI-11
# IDENTIFICADOR CON ESPACIOS
# =========================

@pytest.mark.parametrize(
    "identificador",
    [
        " ",
        "     ",
        "\t\n"
    ]
)
def test_identificador_solo_espacios(identificador):

    with pytest.raises(ValidationError):

        UnidadCreate(
            identificador=identificador
        )


# =========================
# CP-UNI-12
# NORMALIZAR IDENTIFICADOR
# =========================

def test_normalizar_identificador():

    data = UnidadCreate(
        identificador="  1° A  "
    )

    assert data.identificador == "1° A"

def test_no_crear_unidad_sin_suscripcion(escenario):

    service, usuario, _ = escenario

    service.suscripcion_service.validar_capacidad.side_effect = (
        HTTPException(
            status_code=402,
            detail="Suscripción requerida"
        )
    )

    data = UnidadCreate(identificador="1° A")

    with pytest.raises(HTTPException) as error:
        service.crear(10, data, usuario)

    assert error.value.status_code == 402

    service.suscripcion_service.validar_capacidad.assert_called_once_with(10)
    service.unidad_repository.crear.assert_not_called()


def test_no_crear_unidad_con_limite_alcanzado(escenario):

    service, usuario, _ = escenario

    service.suscripcion_service.validar_capacidad.side_effect = (
        HTTPException(
            status_code=409,
            detail="Límite de unidades alcanzado"
        )
    )

    data = UnidadCreate(identificador="1° A")

    with pytest.raises(HTTPException) as error:
        service.crear(10, data, usuario)

    assert error.value.status_code == 409

    service.suscripcion_service.validar_capacidad.assert_called_once_with(10)
    service.unidad_repository.crear.assert_not_called()