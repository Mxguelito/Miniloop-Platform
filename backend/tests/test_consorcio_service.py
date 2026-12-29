from unittest.mock import MagicMock

import pytest
from fastapi import HTTPException

from services.consorcio_service import ConsorcioService
from models.auditoria_admin import AuditoriaAdmin
from schemas.consorcio import ConsorcioCreate


# =========================
# FIXTURE
# =========================

@pytest.fixture
def escenario():

    db = MagicMock()

    service = ConsorcioService(db)

    service.repository = MagicMock()
    service.unidad_repository = MagicMock()

    usuario = MagicMock()
    usuario.id = 1

    consorcio = MagicMock()
    consorcio.id = 10
    consorcio.nombre = "Consorcio Central"
    consorcio.direccion = "Manzana 5"
    consorcio.estado = "ACTIVO"

    unidad = MagicMock()
    unidad.id = 20
    unidad.consorcio_id = 10

    relacion = MagicMock()
    relacion.usuario_id = 2
    relacion.consorcio_id = 10
    relacion.unidad_id = 20

    service.repository.crear.return_value = consorcio

    service.repository.listar_por_usuario.return_value = [
        consorcio
    ]

    service.repository.buscar_para_usuario.return_value = (
        consorcio
    )

    service.repository.obtener_rol_usuario.return_value = (
        "ADMINISTRADOR"
    )

    service.repository.es_administrador.return_value = True

    service.repository.asignar_unidad.return_value = relacion

    service.unidad_repository.listar_por_consorcio.return_value = [
        unidad
    ]

    return service, usuario, consorcio


# =========================
# CP-CON-01
# CREAR CONSORCIO
# =========================

def test_crear_consorcio(escenario):

    service, usuario, consorcio = escenario

    service.plan_service = MagicMock()
    service.suscripcion_repository = MagicMock()

    plan = MagicMock()
    plan.codigo = "professional"

    service.plan_service.obtener.return_value = plan

    consorcio.estado = "PENDIENTE_PAGO"

    data = ConsorcioCreate(
        nombre="Consorcio Central",
        direccion="Manzana 5",
        plan_codigo="professional"
    )

    resultado = service.crear(
        data,
        usuario
    )

    assert resultado == consorcio
    assert resultado.estado == "PENDIENTE_PAGO"

    service.plan_service.obtener.assert_called_once_with(
        "professional"
    )

    service.repository.crear.assert_called_once_with(
        nombre="Consorcio Central",
        direccion="Manzana 5",
        usuario_id=1,
        estado="PENDIENTE_PAGO",
        confirmar=False
    )

    service.suscripcion_repository.crear_pendiente.assert_called_once_with(
        consorcio_id=10,
        plan=plan
    )

    service.db.commit.assert_called_once()
    service.db.refresh.assert_called_once_with(consorcio)


def test_rechazar_consorcio_sin_plan(escenario):

    service, usuario, _ = escenario

    data = ConsorcioCreate(
        nombre="Consorcio Central",
        direccion="Manzana 5"
    )

    with pytest.raises(HTTPException) as error:

        service.crear(
            data,
            usuario
        )

    assert error.value.status_code == 400

    service.repository.crear.assert_not_called()
    service.db.commit.assert_not_called()


# =========================
# CP-CON-02
# LISTAR MIS CONSORCIOS
# =========================

def test_listar_mis_consorcios(escenario):

    service, usuario, consorcio = escenario

    resultado = service.listar_del_usuario(
        usuario
    )

    assert resultado == [consorcio]

    service.repository.listar_por_usuario.assert_called_once_with(
        usuario.id
    )


# =========================
# CP-CON-03
# USUARIO SIN CONSORCIOS
# =========================

def test_usuario_sin_consorcios(escenario):

    service, usuario, _ = escenario

    service.repository.listar_por_usuario.return_value = []

    resultado = service.listar_del_usuario(
        usuario
    )

    assert resultado == []


# =========================
# CP-CON-04
# CONSULTAR CONSORCIO
# =========================



@pytest.mark.parametrize(
    "rol",
    [
        "ADMINISTRADOR",
        "MIEMBRO"
    ]
)
@pytest.mark.parametrize(
    "suscripcion_vigente",
    [True, False]
)
def test_consultar_consorcio(
    escenario,
    rol,
    suscripcion_vigente
):

    service, usuario, _ = escenario

    service.repository.obtener_rol_usuario.return_value = rol

    service.suscripcion_repository = MagicMock()

    service.suscripcion_repository.obtener_vigente.return_value = (
        object() if suscripcion_vigente else None
    )

    resultado = service.obtener_del_usuario(
        10,
        usuario
    )

    assert resultado == {
        "id": 10,
        "nombre": "Consorcio Central",
        "direccion": "Manzana 5",
        "estado": "ACTIVO",
        "rol": rol,
        "suscripcion_vigente": suscripcion_vigente
    }

    service.repository.buscar_para_usuario.assert_called_once_with(
    10,
    usuario.id
)

    service.suscripcion_repository.obtener_vigente.assert_called_once_with(
    10
)



# =========================
# CP-CON-05
# USUARIO EXTERNO
# =========================

def test_usuario_externo_no_consulta(escenario):

    service, usuario, _ = escenario

    service.repository.buscar_para_usuario.return_value = None

    with pytest.raises(HTTPException) as error:

        service.obtener_del_usuario(
            10,
            usuario
        )

    assert error.value.status_code == 404

    service.repository.obtener_rol_usuario.assert_not_called()


# =========================
# CP-CON-06
# LISTAR MIEMBROS
# =========================

@pytest.mark.parametrize("avatar", [None, "dGVzdA=="], ids=["without-avatar", "with-avatar"])
def test_listar_miembros(escenario, avatar):

    service, usuario, _ = escenario

    miembro = MagicMock()

    miembro.id = 2
    miembro.nombre = "Vecino de prueba"
    miembro.email = "vecino@example.com"
    miembro.avatar = avatar

    service.repository.listar_miembros.return_value = [
        (miembro, "MIEMBRO", 20)
    ]

    resultado = service.listar_miembros(
        10,
        usuario
    )

    assert resultado == [
        {
            "id": 2,
            "nombre": "Vecino de prueba",
            "avatar": avatar,
            "email": "vecino@example.com",
            "rol": "MIEMBRO",
            "unidad_id": 20
        }
    ]

    service.repository.listar_miembros.assert_called_once_with(
        10
    )


# =========================
# CP-CON-07
# EXTERNO NO LISTA MIEMBROS
# =========================

def test_externo_no_lista_miembros(escenario):

    service, usuario, _ = escenario

    service.repository.buscar_para_usuario.return_value = None

    with pytest.raises(HTTPException) as error:

        service.listar_miembros(
            10,
            usuario
        )

    assert error.value.status_code == 404

    service.repository.listar_miembros.assert_not_called()


# =========================
# CP-CON-08
# ASIGNAR UNIDAD
# =========================

def test_administrador_asigna_unidad(escenario):

    service, usuario, _ = escenario

    resultado = service.asignar_unidad(
        consorcio_id=10,
        usuario_id=2,
        unidad_id=20,
        usuario=usuario
    )

    assert resultado == {
        "usuario_id": 2,
        "consorcio_id": 10,
        "unidad_id": 20,
        "mensaje": "Unidad asignada correctamente"
    }

    service.repository.asignar_unidad.assert_called_once_with(
        consorcio_id=10,
        usuario_id=2,
        unidad_id=20, actor_id=usuario.id
    )


# =========================
# CP-CON-09
# VECINO NO ASIGNA UNIDADES
# =========================

def test_vecino_no_asigna_unidad(escenario):

    service, usuario, _ = escenario

    service.repository.es_administrador.return_value = False

    with pytest.raises(HTTPException) as error:

        service.asignar_unidad(
            consorcio_id=10,
            usuario_id=2,
            unidad_id=20,
            usuario=usuario
        )

    assert error.value.status_code == 403

    service.unidad_repository.listar_por_consorcio.assert_not_called()

    service.repository.asignar_unidad.assert_not_called()


# =========================
# CP-CON-10
# UNIDAD DE OTRO CONSORCIO
# =========================

def test_no_asignar_unidad_ajena(escenario):

    service, usuario, _ = escenario

    with pytest.raises(HTTPException) as error:

        service.asignar_unidad(
            consorcio_id=10,
            usuario_id=2,
            unidad_id=999,
            usuario=usuario
        )

    assert error.value.status_code == 404

    service.unidad_repository.listar_por_consorcio.assert_called_once_with(
        10
    )

    service.repository.asignar_unidad.assert_not_called()


# =========================
# CP-CON-11
# USUARIO NO PERTENECE
# AL CONSORCIO
# =========================

def test_no_asignar_unidad_a_usuario_externo(escenario):

    service, usuario, _ = escenario

    service.repository.asignar_unidad.return_value = None

    with pytest.raises(HTTPException) as error:

        service.asignar_unidad(
            consorcio_id=10,
            usuario_id=999,
            unidad_id=20,
            usuario=usuario
        )

    assert error.value.status_code == 404


@pytest.fixture
def alta_db():
    from sqlalchemy import create_engine
    from sqlalchemy.orm import Session
    from database import Base
    from models.usuario import Usuario
    from models.consorcio import Consorcio
    from models.usuario_consorcio import UsuarioConsorcio
    from models.unidad import Unidad
    from models.zona import Zona
    from models.zona_comercial_consorcio import ZonaComercialConsorcio
    from models.plan import Plan
    from models.suscripcion import Suscripcion
    import models.pedido  # noqa: F401
    import models.pedido_item  # noqa: F401

    engine = create_engine("sqlite:///:memory:")
    Base.metadata.create_all(engine, tables=[m.__table__ for m in (
        Usuario, Consorcio, UsuarioConsorcio, Unidad, Zona,
        ZonaComercialConsorcio, Plan, Suscripcion, AuditoriaAdmin,
    )])
    try:
        with Session(engine) as db:
            usuario = Usuario(nombre="Persona ficticia", email="alta@example.com", password_hash="ficticio")
            db.add_all([usuario, Zona(id=1, nombre="Barrio A"), Zona(id=2, nombre="Barrio B", estado="INACTIVA"),
                        Plan(codigo="test", nombre="Plan de prueba", precio_mensual=100, limite_unidades=12)])
            db.commit()
            yield db, usuario
    finally:
        engine.dispose()


@pytest.mark.parametrize("zona_id", [1, None])
def test_alta_guarda_zona_y_suscripcion_pendiente(alta_db, zona_id):
    from sqlalchemy import select
    from models.usuario_consorcio import UsuarioConsorcio
    from models.zona_comercial_consorcio import ZonaComercialConsorcio
    from models.suscripcion import Suscripcion

    db, usuario = alta_db
    resultado = ConsorcioService(db).crear(ConsorcioCreate(
        nombre="Edificio ficticio", direccion="Calle ficticia", plan_codigo="test", zona_id=zona_id
    ), usuario)
    db.expire_all()
    assert resultado.estado == "PENDIENTE_PAGO"
    vinculo = db.get(ZonaComercialConsorcio, resultado.id)
    assert (vinculo.zona_id if vinculo else None) == zona_id
    miembro = db.scalar(select(UsuarioConsorcio).where(UsuarioConsorcio.consorcio_id == resultado.id))
    assert miembro.usuario_id == usuario.id and miembro.rol == "ADMINISTRADOR"
    suscripcion = db.scalar(select(Suscripcion).where(Suscripcion.consorcio_id == resultado.id))
    assert suscripcion.estado == "PENDIENTE"
    eventos = db.scalars(select(AuditoriaAdmin).order_by(AuditoriaAdmin.id)).all()
    esperados = [("CONSORCIO_CREADO", resultado.id)]
    if zona_id is not None:
        esperados.append(("CONSORCIO_ZONA_VINCULADA", zona_id))
    assert [(e.accion, e.objeto_id) for e in eventos] == esperados
    assert all(e.actor_id == usuario.id and e.consorcio_id == resultado.id for e in eventos)


@pytest.mark.parametrize("zona_id", [2, 999])
def test_alta_rechaza_zona_inactiva_o_inexistente(alta_db, zona_id):
    from sqlalchemy import select, func
    from models.consorcio import Consorcio
    from models.usuario_consorcio import UsuarioConsorcio
    from models.zona_comercial_consorcio import ZonaComercialConsorcio
    from models.suscripcion import Suscripcion

    db, usuario = alta_db
    with pytest.raises(HTTPException) as error:
        ConsorcioService(db).crear(ConsorcioCreate(
            nombre="Edificio ficticio", direccion="Calle ficticia", plan_codigo="test", zona_id=zona_id
        ), usuario)
    assert error.value.status_code == 422
    for modelo in (Consorcio, UsuarioConsorcio, ZonaComercialConsorcio, Suscripcion, AuditoriaAdmin):
        assert db.scalar(select(func.count()).select_from(modelo)) == 0


def test_alta_revierte_todo_si_falla_suscripcion(alta_db):
    from sqlalchemy import select, func
    from models.consorcio import Consorcio
    from models.usuario_consorcio import UsuarioConsorcio
    from models.zona_comercial_consorcio import ZonaComercialConsorcio
    from models.suscripcion import Suscripcion

    db, usuario = alta_db
    service = ConsorcioService(db)
    crear_pendiente = service.suscripcion_repository.crear_pendiente
    def fallar_despues_de_insertar(**kwargs):
        crear_pendiente(**kwargs)
        raise RuntimeError("Fallo simulado")
    service.suscripcion_repository.crear_pendiente = fallar_despues_de_insertar
    with pytest.raises(RuntimeError):
        service.crear(ConsorcioCreate(
            nombre="Edificio ficticio", direccion="Calle ficticia", plan_codigo="test", zona_id=1
        ), usuario)
    for modelo in (Consorcio, UsuarioConsorcio, ZonaComercialConsorcio, Suscripcion, AuditoriaAdmin):
        assert db.scalar(select(func.count()).select_from(modelo)) == 0


def test_alta_revierte_todo_si_falla_auditoria(alta_db, monkeypatch):
    from sqlalchemy import func, select
    from models.consorcio import Consorcio
    from models.usuario_consorcio import UsuarioConsorcio
    from models.zona_comercial_consorcio import ZonaComercialConsorcio
    from models.suscripcion import Suscripcion
    import services.consorcio_service as servicio

    db, usuario = alta_db
    original = servicio.registrar_accion_consorcio

    def fallar_despues_del_evento(*args):
        original(*args)
        db.flush()
        raise RuntimeError("Fallo simulado de auditoría")

    monkeypatch.setattr(servicio, "registrar_accion_consorcio", fallar_despues_del_evento)
    with pytest.raises(RuntimeError):
        ConsorcioService(db).crear(ConsorcioCreate(
            nombre="Edificio ficticio", direccion="Calle ficticia", plan_codigo="test", zona_id=1
        ), usuario)
    for modelo in (Consorcio, UsuarioConsorcio, ZonaComercialConsorcio, Suscripcion, AuditoriaAdmin):
        assert db.scalar(select(func.count()).select_from(modelo)) == 0
