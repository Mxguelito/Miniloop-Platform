import string
from unittest.mock import MagicMock

import pytest
from fastapi import HTTPException

from services.invitacion_consorcio_service import (
    InvitacionConsorcioService
)


# =========================
# FIXTURE
# =========================

@pytest.fixture
def escenario():

    db = MagicMock()

    service = InvitacionConsorcioService(db)

    service.repository = MagicMock()
    service.consorcio_repository = MagicMock()

    usuario = MagicMock()
    usuario.id = 1

    consorcio = MagicMock()
    consorcio.id = 10
    consorcio.nombre = "Consorcio Central"

    invitacion = MagicMock()
    invitacion.id = 5
    invitacion.consorcio_id = 10
    invitacion.creada_por = 1
    invitacion.codigo = "ABC123"
    invitacion.estado = "ACTIVA"

    service.repository.crear.return_value = invitacion

    service.repository.buscar_por_codigo.return_value = (
        invitacion
    )

    service.consorcio_repository.es_administrador.return_value = True

    service.consorcio_repository.es_miembro.return_value = False

    service.consorcio_repository.buscar_para_usuario.return_value = (
        consorcio
    )

    return service, usuario, consorcio, invitacion


# =========================
# CP-INV-01
# GENERAR CODIGO
# =========================

def test_generar_codigo(escenario):

    service, _, _, _ = escenario

    codigo = service._generar_codigo()

    caracteres = (
        string.ascii_uppercase
        + string.digits
    )

    assert len(codigo) == 6

    assert all(
        caracter in caracteres
        for caracter in codigo
    )


# =========================
# CP-INV-02
# ADMINISTRADOR CREA INVITACION
# =========================

def test_administrador_crea_invitacion(escenario):

    service, usuario, _, invitacion = escenario

    service._generar_codigo = MagicMock(
        return_value="ABC123"
    )

    resultado = service.crear(
        10,
        usuario
    )

    assert resultado == invitacion

    service.consorcio_repository.es_administrador.assert_called_once_with(
        10,
        usuario.id
    )

    service.repository.crear.assert_called_once_with(
        consorcio_id=10,
        creada_por=1,
        codigo="ABC123"
    )


# =========================
# CP-INV-03
# VECINO NO CREA INVITACIONES
# =========================

def test_vecino_no_crea_invitacion(escenario):

    service, usuario, _, _ = escenario

    service.consorcio_repository.es_administrador.return_value = False

    with pytest.raises(HTTPException) as error:

        service.crear(
            10,
            usuario
        )

    assert error.value.status_code == 403

    service.repository.crear.assert_not_called()


# =========================
# CP-INV-04
# CONSORCIO AJENO
# =========================

def test_no_crear_invitacion_en_consorcio_ajeno(
    escenario
):

    service, usuario, _, _ = escenario

    service.consorcio_repository.es_administrador.return_value = False

    with pytest.raises(HTTPException) as error:

        service.crear(
            999,
            usuario
        )

    assert error.value.status_code == 403

    service.consorcio_repository.es_administrador.assert_called_once_with(
        999,
        usuario.id
    )

    service.repository.crear.assert_not_called()


# =========================
# CP-INV-05
# UNIRSE AL CONSORCIO
# =========================

def test_unirse_al_consorcio(escenario):

    service, usuario, consorcio, invitacion = escenario

    resultado = service.unirse(
        "ABC123",
        usuario
    )

    assert resultado == consorcio

    service.repository.buscar_por_codigo.assert_called_once_with(
        "ABC123",
        bloquear=True
    )

    service.consorcio_repository.agregar_miembro.assert_called_once_with(
        consorcio_id=10,
        usuario_id=1,
        confirmar=False
    )

    service.repository.marcar_como_usada.assert_called_once_with(
        invitacion,
        confirmar=False
    )

    service.consorcio_repository.buscar_para_usuario.assert_called_once_with(
        10,
        usuario.id
    )

    service.db.commit.assert_called_once()

    service.db.rollback.assert_not_called()


# =========================
# CP-INV-06
# NORMALIZAR CODIGO
# =========================

@pytest.mark.parametrize(
    "codigo",
    [
        "abc123",
        "  ABC123  ",
        "  abc123  "
    ]
)
def test_normalizar_codigo(escenario, codigo):

    service, usuario, consorcio, _ = escenario

    resultado = service.unirse(
        codigo,
        usuario
    )

    assert resultado == consorcio

    service.repository.buscar_por_codigo.assert_called_once_with(
        "ABC123",
        bloquear=True
    )


# =========================
# CP-INV-07
# CODIGO INEXISTENTE
# =========================

def test_codigo_inexistente(escenario):

    service, usuario, _, _ = escenario

    service.repository.buscar_por_codigo.return_value = None

    with pytest.raises(HTTPException) as error:

        service.unirse(
            "ZZZ999",
            usuario
        )

    assert error.value.status_code == 404

    service.consorcio_repository.agregar_miembro.assert_not_called()

    service.repository.marcar_como_usada.assert_not_called()

    service.db.commit.assert_not_called()

    service.db.rollback.assert_called_once()


# =========================
# CP-INV-08
# INVITACION NO DISPONIBLE
# =========================

@pytest.mark.parametrize(
    "estado",
    [
        "USADA",
        "CANCELADA",
        "EXPIRADA"
    ]
)
def test_invitacion_no_disponible(
    escenario,
    estado
):

    service, usuario, _, invitacion = escenario

    invitacion.estado = estado

    with pytest.raises(HTTPException) as error:

        service.unirse(
            "ABC123",
            usuario
        )

    assert error.value.status_code == 400

    service.consorcio_repository.agregar_miembro.assert_not_called()

    service.repository.marcar_como_usada.assert_not_called()

    service.db.commit.assert_not_called()

    service.db.rollback.assert_called_once()


# =========================
# CP-INV-09
# MEMBRESIA DUPLICADA
# =========================

def test_usuario_ya_pertenece(escenario):

    service, usuario, _, _ = escenario

    service.consorcio_repository.es_miembro.return_value = True

    with pytest.raises(HTTPException) as error:

        service.unirse(
            "ABC123",
            usuario
        )

    assert error.value.status_code == 409

    service.consorcio_repository.agregar_miembro.assert_not_called()

    service.repository.marcar_como_usada.assert_not_called()

    service.db.commit.assert_not_called()

    service.db.rollback.assert_called_once()


# =========================
# CP-INV-10
# CONSORCIO NO ENCONTRADO
# =========================

def test_consorcio_no_encontrado(escenario):

    service, usuario, _, _ = escenario

    service.consorcio_repository.buscar_para_usuario.return_value = None

    with pytest.raises(HTTPException) as error:

        service.unirse(
            "ABC123",
            usuario
        )

    assert error.value.status_code == 404

    service.db.commit.assert_not_called()

    service.db.rollback.assert_called_once()


# =========================
# CP-INV-11
# ERROR AL AGREGAR MIEMBRO
# =========================

def test_rollback_al_fallar_membresia(escenario):

    service, usuario, _, _ = escenario

    service.consorcio_repository.agregar_miembro.side_effect = (
        RuntimeError("Error al agregar miembro")
    )

    with pytest.raises(RuntimeError):

        service.unirse(
            "ABC123",
            usuario
        )

    service.repository.marcar_como_usada.assert_not_called()

    service.db.commit.assert_not_called()

    service.db.rollback.assert_called_once()


# =========================
# CP-INV-12
# ERROR AL CONSUMIR INVITACION
# =========================

def test_rollback_al_fallar_invitacion(escenario):

    service, usuario, _, _ = escenario

    service.repository.marcar_como_usada.side_effect = (
        RuntimeError("Error al consumir invitacion")
    )

    with pytest.raises(RuntimeError):

        service.unirse(
            "ABC123",
            usuario
        )

    service.consorcio_repository.agregar_miembro.assert_called_once()

    service.db.commit.assert_not_called()

    service.db.rollback.assert_called_once()


# =========================
# CP-INV-13
# ERROR AL CONFIRMAR
# =========================

def test_rollback_al_fallar_commit(escenario):

    service, usuario, _, _ = escenario

    service.db.commit.side_effect = (
        RuntimeError("Error de base de datos")
    )

    with pytest.raises(RuntimeError):

        service.unirse(
            "ABC123",
            usuario
        )

    service.db.commit.assert_called_once()

    service.db.rollback.assert_called_once()


# =========================
# CP-INV-14
# ERROR AL BUSCAR INVITACION
# =========================

def test_rollback_al_fallar_busqueda(escenario):

    service, usuario, _, _ = escenario

    service.repository.buscar_por_codigo.side_effect = (
        RuntimeError("Error al consultar invitacion")
    )

    with pytest.raises(RuntimeError):

        service.unirse(
            "ABC123",
            usuario
        )

    service.consorcio_repository.agregar_miembro.assert_not_called()

    service.db.commit.assert_not_called()

    service.db.rollback.assert_called_once()


# =========================
# CP-INV-15
# ORDEN DE LA TRANSACCION
# =========================

def test_orden_transaccion(escenario):

    service, usuario, consorcio, invitacion = escenario

    operaciones = []

    def buscar(*args, **kwargs):

        operaciones.append("bloquear")

        return invitacion

    def agregar(*args, **kwargs):

        operaciones.append("agregar")

    def consumir(*args, **kwargs):

        operaciones.append("consumir")

    def consultar(*args, **kwargs):

        operaciones.append("consultar")

        return consorcio

    def confirmar():

        operaciones.append("commit")

    service.repository.buscar_por_codigo.side_effect = buscar

    service.consorcio_repository.agregar_miembro.side_effect = agregar

    service.repository.marcar_como_usada.side_effect = consumir

    service.consorcio_repository.buscar_para_usuario.side_effect = consultar

    service.db.commit.side_effect = confirmar

    resultado = service.unirse(
        "ABC123",
        usuario
    )

    assert resultado == consorcio

    assert operaciones == [
        "bloquear",
        "agregar",
        "consumir",
        "consultar",
        "commit"
    ]

    service.db.rollback.assert_not_called()