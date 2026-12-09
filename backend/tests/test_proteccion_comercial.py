from unittest.mock import MagicMock

import pytest
from fastapi import HTTPException

from services.unidad_service import UnidadService
from services.gasto_service import GastoService
from services.ingreso_service import IngresoService
from services.expensa_service import ExpensaService
from services.liquidacion_service import LiquidacionService
from services.resumen_economico_service import ResumenEconomicoService
from services.comunicado_service import ComunicadoService
from services.invitacion_consorcio_service import InvitacionConsorcioService
from services.consorcio_service import ConsorcioService


# =========================
# OPERACIONES PROTEGIDAS
# =========================

OPERACIONES = [
    (UnidadService, "crear", (10, MagicMock())),
    (UnidadService, "listar", (10,)),

    (GastoService, "crear", (10, MagicMock())),
    (GastoService, "listar", (10,)),

    (IngresoService, "crear", (10, MagicMock())),
    (IngresoService, "listar", (10,)),

    (ExpensaService, "crear", (10, MagicMock())),
    (ExpensaService, "listar_por_periodo", (10, 12, 2026)),
    (ExpensaService, "registrar_pago", (10, 1)),
    (ExpensaService, "listar_mis_expensas", (10,)),

    (LiquidacionService, "generar", (10, MagicMock())),
    (LiquidacionService, "listar", (10,)),
    (LiquidacionService, "obtener_detalle", (10, 1)),

    (ResumenEconomicoService, "obtener", (10,)),

    (ComunicadoService, "crear", (10, MagicMock())),
    (ComunicadoService, "listar", (10,)),

    (InvitacionConsorcioService, "crear", (10,)),

    (ConsorcioService, "listar_miembros", (10,)),
    (ConsorcioService, "asignar_unidad", (10, 2, 1)),
]


# =========================
# PREPARAR ESCENARIO
# =========================

def preparar_servicio(clase):

    db = MagicMock()
    usuario = MagicMock()
    usuario.id = 1

    service = clase(db)

    # Simular repositorios
    for nombre in vars(service):
        if nombre.endswith("repository"):
            setattr(service, nombre, MagicMock())

    # Conservar el servicio comercial real
    service.suscripcion_service.repository = MagicMock()

    # Simular ausencia de suscripcion vigente
    service.suscripcion_service.repository.obtener_vigente.return_value = None

    return service, usuario, db


# =========================
# BLOQUEAR OPERACIONES
# =========================

@pytest.mark.parametrize(
    "clase, metodo, argumentos",
    OPERACIONES,
    ids=[
        f"{clase.__name__}.{metodo}"
        for clase, metodo, _ in OPERACIONES
    ]
)
def test_bloquear_operacion_sin_suscripcion(
    clase,
    metodo,
    argumentos
):

    service, usuario, db = preparar_servicio(clase)

    operacion = getattr(service, metodo)

    with pytest.raises(HTTPException) as error:

        operacion(*argumentos, usuario)

    assert error.value.status_code == 402

    service.suscripcion_service.repository.obtener_vigente.assert_called_once_with(
        10
    )

    db.commit.assert_not_called()

    # Verificar que no se registren modificaciones
    for nombre, repository in vars(service).items():

        if nombre.endswith("repository"):

            repository.crear.assert_not_called()
            repository.asignar_unidad.assert_not_called()
            repository.agregar_miembro.assert_not_called()


# =========================
# RESPETAR PERMISOS
# =========================

def test_priorizar_permisos_del_administrador():

    service, usuario, db = preparar_servicio(
        GastoService
    )

    service.consorcio_repository.es_administrador.return_value = False

    with pytest.raises(HTTPException) as error:

        service.crear(
            10,
            MagicMock(),
            usuario
        )

    assert error.value.status_code == 403

    service.suscripcion_service.repository.obtener_vigente.assert_not_called()

    service.gasto_repository.crear.assert_not_called()

    db.commit.assert_not_called()


# =========================
# BLOQUEAR USO DE INVITACION
# =========================

def test_bloquear_invitacion_sin_suscripcion():

    service, usuario, db = preparar_servicio(
        InvitacionConsorcioService
    )

    invitacion = MagicMock()
    invitacion.consorcio_id = 10
    invitacion.estado = "ACTIVA"

    service.repository.buscar_por_codigo.return_value = invitacion

    service.consorcio_repository.es_miembro.return_value = False

    with pytest.raises(HTTPException) as error:

        service.unirse(
            "ABC123",
            usuario
        )

    assert error.value.status_code == 402

    service.suscripcion_service.repository.obtener_vigente.assert_called_once_with(
        10
    )

    service.consorcio_repository.agregar_miembro.assert_not_called()

    service.repository.marcar_como_usada.assert_not_called()

    db.commit.assert_not_called()
    db.rollback.assert_called_once()