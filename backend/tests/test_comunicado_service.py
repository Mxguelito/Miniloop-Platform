from importlib import import_module
from pkgutil import iter_modules
from unittest.mock import MagicMock

import pytest
import models

from fastapi import HTTPException
from pydantic import ValidationError

from services.comunicado_service import ComunicadoService
from schemas.comunicado import ComunicadoCreate
from repositories.comunicado_repository import ComunicadoRepository


# =========================
# INICIALIZAR MODELOS
# =========================

for modulo in iter_modules(models.__path__):
    import_module(f"models.{modulo.name}")


# =========================
# FIXTURE
# =========================

@pytest.fixture
def escenario():

    db = MagicMock()

    service = ComunicadoService(db)

    service.repository = MagicMock()
    service.consorcio_repository = MagicMock()

    usuario = MagicMock()
    usuario.id = 1

    comunicado = MagicMock()
    comunicado.id = 50
    comunicado.consorcio_id = 10
    comunicado.autor_id = 1
    comunicado.titulo = "Mantenimiento"
    comunicado.mensaje = "Se realizará una reparación."

    service.consorcio_repository.es_administrador.return_value = True

    service.consorcio_repository.es_miembro.return_value = True

    service.repository.crear.return_value = comunicado

    service.repository.listar_por_consorcio.return_value = [
        comunicado
    ]

    return service, usuario, comunicado


# =========================
# CP-COM-01
# ADMINISTRADOR PUBLICA
# =========================

def test_administrador_publica_comunicado(escenario):

    service, usuario, comunicado = escenario

    data = ComunicadoCreate(
        titulo="Mantenimiento",
        mensaje="Se realizará una reparación."
    )

    resultado = service.crear(
        10,
        data,
        usuario
    )

    assert resultado == comunicado

    service.repository.crear.assert_called_once_with(
        consorcio_id=10,
        autor_id=usuario.id,
        titulo=data.titulo,
        mensaje=data.mensaje,
        categoria=data.categoria,
        importante=data.importante
    )


# =========================
# CP-COM-02
# VECINO NO PUBLICA
# =========================

def test_vecino_no_publica_comunicado(escenario):

    service, usuario, _ = escenario

    service.consorcio_repository.es_administrador.return_value = False

    data = ComunicadoCreate(
        titulo="Aviso",
        mensaje="Mensaje de prueba"
    )

    with pytest.raises(HTTPException) as error:

        service.crear(
            10,
            data,
            usuario
        )

    assert error.value.status_code == 403

    service.repository.crear.assert_not_called()


# =========================
# CP-COM-03
# NO PUBLICAR EN CONSORCIO AJENO
# =========================

def test_no_publicar_en_consorcio_ajeno(escenario):

    service, usuario, _ = escenario

    service.consorcio_repository.es_administrador.return_value = False

    data = ComunicadoCreate(
        titulo="Aviso",
        mensaje="Mensaje de prueba"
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

    service.repository.crear.assert_not_called()


# =========================
# CP-COM-04
# MIEMBRO LISTA COMUNICADOS
# =========================

def test_miembro_lista_comunicados(escenario):

    service, usuario, comunicado = escenario

    resultado = service.listar(
        10,
        usuario
    )

    assert resultado == [comunicado]

    service.consorcio_repository.es_miembro.assert_called_once_with(
        10,
        usuario.id
    )

    service.repository.listar_por_consorcio.assert_called_once_with(
        10
    )


# =========================
# CP-COM-05
# EXTERNO NO LISTA COMUNICADOS
# =========================

def test_externo_no_lista_comunicados(escenario):

    service, usuario, _ = escenario

    service.consorcio_repository.es_miembro.return_value = False

    with pytest.raises(HTTPException) as error:

        service.listar(
            10,
            usuario
        )

    assert error.value.status_code == 403

    service.repository.listar_por_consorcio.assert_not_called()


# =========================
# CP-COM-06
# CONSORCIO SIN COMUNICADOS
# =========================

def test_consorcio_sin_comunicados(escenario):

    service, usuario, _ = escenario

    service.repository.listar_por_consorcio.return_value = []

    resultado = service.listar(
        10,
        usuario
    )

    assert resultado == []


# =========================
# CP-COM-07
# MULTIPLES COMUNICADOS
# =========================

def test_multiples_comunicados(escenario):

    service, usuario, comunicado = escenario

    segundo_comunicado = MagicMock()

    segundo_comunicado.id = 51
    segundo_comunicado.titulo = "Reunión"
    segundo_comunicado.mensaje = "Reunión de propietarios."

    service.repository.listar_por_consorcio.return_value = [
        comunicado,
        segundo_comunicado
    ]

    resultado = service.listar(
        10,
        usuario
    )

    assert len(resultado) == 2

    assert resultado[0].id == 50
    assert resultado[1].id == 51


# =========================
# CP-COM-08
# IDENTIDAD DEL AUTOR
# =========================

def test_identidad_del_autor(escenario):

    service, usuario, _ = escenario

    usuario.id = 25

    data = ComunicadoCreate(
        titulo="Reunión",
        mensaje="Reunión de propietarios."
    )

    service.crear(
        10,
        data,
        usuario
    )

    service.repository.crear.assert_called_once_with(
        consorcio_id=10,
        autor_id=25,
        titulo=data.titulo,
        mensaje=data.mensaje,
        categoria=data.categoria,
        importante=data.importante
    )


# =========================
# CP-COM-09
# CONTENIDO INVALIDO
# =========================

@pytest.mark.parametrize(
    "titulo, mensaje",
    [
        ("", "Mensaje válido"),
        ("   ", "Mensaje válido"),
        ("\t\n", "Mensaje válido"),
        ("A" * 151, "Mensaje válido"),
        ("Título válido", ""),
        ("Título válido", "   "),
        ("Título válido", "\t\n"),
        ("Título válido", "A" * 5001)
    ]
)
def test_contenido_invalido(titulo, mensaje):

    with pytest.raises(ValidationError):

        ComunicadoCreate(
            titulo=titulo,
            mensaje=mensaje
        )


# =========================
# CP-COM-10
# NORMALIZAR CONTENIDO
# =========================

def test_normalizar_contenido():

    data = ComunicadoCreate(
        titulo="   Mantenimiento   ",
        mensaje="   Reparación del edificio.   "
    )

    assert data.titulo == "Mantenimiento"

    assert data.mensaje == "Reparación del edificio."


# =========================
# CP-COM-11
# LONGITUD MAXIMA
# =========================

def test_longitud_maxima():

    data = ComunicadoCreate(
        titulo="A" * 150,
        mensaje="B" * 5000
    )

    assert len(data.titulo) == 150

    assert len(data.mensaje) == 5000


# =========================
# CP-COM-12
# REPOSITORIO CREA COMUNICADO
# =========================

def test_repositorio_crea_comunicado():

    db = MagicMock()

    repository = ComunicadoRepository(db)

    resultado = repository.crear(
        consorcio_id=10,
        autor_id=1,
        titulo="Mantenimiento",
        mensaje="Reparación del edificio."
    )

    assert resultado.consorcio_id == 10
    assert resultado.autor_id == 1
    assert resultado.titulo == "Mantenimiento"
    assert resultado.mensaje == "Reparación del edificio."

    db.add.assert_called_once_with(resultado)

    db.commit.assert_called_once()

    db.refresh.assert_called_once_with(resultado)

    db.rollback.assert_not_called()


# =========================
# CP-COM-13
# ROLLBACK ANTE ERRORES
# =========================

@pytest.mark.parametrize(
    "operacion",
    ["add", "commit"]
)
def test_repositorio_rollback(operacion):

    db = MagicMock()

    repository = ComunicadoRepository(db)

    getattr(db, operacion).side_effect = RuntimeError(
        "Error de base de datos"
    )

    with pytest.raises(RuntimeError):

        repository.crear(
            consorcio_id=10,
            autor_id=1,
            titulo="Mantenimiento",
            mensaje="Reparación del edificio."
        )

    db.rollback.assert_called_once()

    db.refresh.assert_not_called()

@pytest.mark.parametrize("categoria", ["GENERAL", "MANTENIMIENTO", "ASAMBLEA", "SEGURIDAD", "EXPENSAS"])
def test_categoria_comunicado(categoria):
    data = ComunicadoCreate(titulo="Aviso", mensaje="Contenido", categoria=categoria, importante=True)
    assert data.categoria == categoria
    assert data.importante is True


def test_categoria_invalida():
    with pytest.raises(ValidationError):
        ComunicadoCreate(titulo="Aviso", mensaje="Contenido", categoria="INVALIDA")



def test_confirmar_lectura(escenario):
    service, usuario, _ = escenario
    service.repository.confirmar_lectura.return_value = True
    assert service.confirmar_lectura(10, 50, usuario) == {"leido": True}
    service.repository.confirmar_lectura.assert_called_once_with(10, 50, usuario.id)


def test_externo_no_confirma_lectura(escenario):
    service, usuario, _ = escenario
    service.consorcio_repository.es_miembro.return_value = False
    with pytest.raises(HTTPException) as error:
        service.confirmar_lectura(10, 50, usuario)
    assert error.value.status_code == 403
    service.repository.confirmar_lectura.assert_not_called()


def test_lectura_comunicado_ajeno(escenario):
    service, usuario, _ = escenario
    service.repository.confirmar_lectura.return_value = False
    with pytest.raises(HTTPException) as error:
        service.confirmar_lectura(10, 999, usuario)
    assert error.value.status_code == 404
