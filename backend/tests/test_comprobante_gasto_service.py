from unittest.mock import MagicMock

import pytest
from fastapi import HTTPException

from services.comprobante_gasto_service import (
    ComprobanteGastoService
)


PDF_VALIDO = b"%PDF-1.4\nComprobante de prueba"


# =========================
# FIXTURE
# =========================

@pytest.fixture
def escenario():

    db = MagicMock()

    service = ComprobanteGastoService(db)

    service.consorcio_repository = MagicMock()
    service.comprobante_repository = MagicMock()

    usuario = MagicMock()
    usuario.id = 1

    gasto = MagicMock()
    gasto.id = 5
    gasto.consorcio_id = 10

    comprobante = MagicMock()
    comprobante.id = 1
    comprobante.gasto_id = 5
    comprobante.nombre_archivo = "factura.pdf"
    comprobante.tipo_contenido = "application/pdf"
    comprobante.contenido = PDF_VALIDO

    service.consorcio_repository.es_administrador.return_value = True

    service.consorcio_repository.es_miembro.return_value = True

    service.comprobante_repository.existe.return_value = False

    service.comprobante_repository.crear.return_value = (
        comprobante
    )

    service.comprobante_repository.obtener_por_gasto.return_value = (
        comprobante
    )

    db.query.return_value.filter.return_value.first.return_value = (
        gasto
    )

    return service, usuario, comprobante, db


# =========================
# CP-CG-01
# ADJUNTAR COMPROBANTE
# =========================

def test_administrador_adjunta_comprobante(escenario):

    service, usuario, comprobante, db = escenario

    resultado = service.adjuntar(
        10,
        5,
        usuario,
        "factura.pdf",
        "application/pdf",
        PDF_VALIDO
    )

    assert resultado == comprobante

    service.comprobante_repository.crear.assert_called_once_with(
        gasto_id=5,
        nombre_archivo="factura.pdf",
        tipo_contenido="application/pdf",
        contenido=PDF_VALIDO
    )

    db.commit.assert_called_once()


# =========================
# CP-CG-02
# VECINO NO PUEDE ADJUNTAR
# =========================

def test_vecino_no_puede_adjuntar(escenario):

    service, usuario, _, db = escenario

    service.consorcio_repository.es_administrador.return_value = False

    with pytest.raises(HTTPException) as error:

        service.adjuntar(
            10,
            5,
            usuario,
            "factura.pdf",
            "application/pdf",
            PDF_VALIDO
        )

    assert error.value.status_code == 403

    service.comprobante_repository.crear.assert_not_called()

    db.commit.assert_not_called()


# =========================
# CP-CG-03
# DESCARGA POR UN MIEMBRO
# =========================

def test_miembro_descarga_comprobante(escenario):

    service, usuario, comprobante, _ = escenario

    service.consorcio_repository.es_administrador.return_value = False

    resultado = service.obtener(
        10,
        5,
        usuario
    )

    assert resultado == comprobante

    assert resultado.contenido == PDF_VALIDO


# =========================
# CP-CG-04
# USUARIO EXTERNO
# =========================

def test_usuario_externo_no_descarga(escenario):

    service, usuario, _, _ = escenario

    service.consorcio_repository.es_miembro.return_value = False

    with pytest.raises(HTTPException) as error:

        service.obtener(
            10,
            5,
            usuario
        )

    assert error.value.status_code == 403

    service.comprobante_repository.obtener_por_gasto.assert_not_called()


# =========================
# CP-CG-05
# COMPROBANTE DUPLICADO
# =========================

def test_comprobante_duplicado(escenario):

    service, usuario, _, db = escenario

    service.comprobante_repository.existe.return_value = True

    with pytest.raises(HTTPException) as error:

        service.adjuntar(
            10,
            5,
            usuario,
            "factura.pdf",
            "application/pdf",
            PDF_VALIDO
        )

    assert error.value.status_code == 409

    service.comprobante_repository.crear.assert_not_called()

    db.commit.assert_not_called()


# =========================
# CP-CG-06
# GASTO NO ENCONTRADO
# =========================

def test_gasto_no_encontrado(escenario):

    service, usuario, _, db = escenario

    db.query.return_value.filter.return_value.first.return_value = None

    with pytest.raises(HTTPException) as error:

        service.adjuntar(
            10,
            999,
            usuario,
            "factura.pdf",
            "application/pdf",
            PDF_VALIDO
        )

    assert error.value.status_code == 404

    service.comprobante_repository.crear.assert_not_called()


# =========================
# CP-CG-07
# GASTO SIN COMPROBANTE
# =========================

def test_gasto_sin_comprobante(escenario):

    service, usuario, _, _ = escenario

    service.comprobante_repository.obtener_por_gasto.return_value = None

    with pytest.raises(HTTPException) as error:

        service.obtener(
            10,
            5,
            usuario
        )

    assert error.value.status_code == 404


# =========================
# CP-CG-08
# ARCHIVO VACÍO
# =========================

def test_archivo_vacio(escenario):

    service, usuario, _, _ = escenario

    with pytest.raises(HTTPException) as error:

        service.adjuntar(
            10,
            5,
            usuario,
            "factura.pdf",
            "application/pdf",
            b""
        )

    assert error.value.status_code == 400


# =========================
# CP-CG-09
# ARCHIVO DEMASIADO GRANDE
# =========================

def test_archivo_supera_limite(escenario):

    service, usuario, _, _ = escenario

    contenido = b"x" * (
        service.MAXIMO_BYTES + 1
    )

    with pytest.raises(HTTPException) as error:

        service.adjuntar(
            10,
            5,
            usuario,
            "factura.pdf",
            "application/pdf",
            contenido
        )

    assert error.value.status_code == 413


# =========================
# CP-CG-10
# FORMATOS NO PERMITIDOS
# =========================

@pytest.mark.parametrize(
    "nombre, tipo, contenido",
    [
        (
            "archivo.exe",
            "application/octet-stream",
            b"contenido"
        ),
        (
            "archivo.txt",
            "text/plain",
            b"contenido"
        ),
        (
            "archivo.pdf",
            "application/pdf",
            b"archivo falso"
        ),
        (
            "archivo.exe",
            "application/pdf",
            PDF_VALIDO
        )
    ]
)
def test_formatos_invalidos(
    escenario,
    nombre,
    tipo,
    contenido
):

    service, usuario, _, _ = escenario

    with pytest.raises(HTTPException) as error:

        service.adjuntar(
            10,
            5,
            usuario,
            nombre,
            tipo,
            contenido
        )

    assert error.value.status_code == 415

    service.comprobante_repository.crear.assert_not_called()


# =========================
# CP-CG-11
# FORMATOS PERMITIDOS
# =========================

@pytest.mark.parametrize(
    "nombre, tipo, contenido",
    [
        (
            "factura.pdf",
            "application/pdf",
            PDF_VALIDO
        ),
        (
            "factura.jpg",
            "image/jpeg",
            b"\xff\xd8\xffcontenido"
        ),
        (
            "factura.jpeg",
            "image/jpeg",
            b"\xff\xd8\xffcontenido"
        ),
        (
            "factura.png",
            "image/png",
            b"\x89PNG\r\n\x1a\ncontenido"
        )
    ]
)
def test_formatos_permitidos(
    escenario,
    nombre,
    tipo,
    contenido
):

    service, usuario, comprobante, _ = escenario

    resultado = service.adjuntar(
        10,
        5,
        usuario,
        nombre,
        tipo,
        contenido
    )

    assert resultado == comprobante


# =========================
# CP-CG-12
# NOMBRE DE ARCHIVO INVÁLIDO
# =========================

@pytest.mark.parametrize(
    "nombre",
    [
        "",
        " ",
        "factura\n.pdf",
        "a" * 256 + ".pdf"
    ]
)
def test_nombre_invalido(escenario, nombre):

    service, usuario, _, _ = escenario

    with pytest.raises(HTTPException) as error:

        service.adjuntar(
            10,
            5,
            usuario,
            nombre,
            "application/pdf",
            PDF_VALIDO
        )

    assert error.value.status_code == 400


# =========================
# CP-CG-13
# LIMPIAR RUTA DEL ARCHIVO
# =========================

def test_limpiar_nombre_archivo(escenario):

    service, usuario, _, _ = escenario

    service.adjuntar(
        10,
        5,
        usuario,
        "../../factura.pdf",
        "application/pdf",
        PDF_VALIDO
    )

    service.comprobante_repository.crear.assert_called_once_with(
        gasto_id=5,
        nombre_archivo="factura.pdf",
        tipo_contenido="application/pdf",
        contenido=PDF_VALIDO
    )