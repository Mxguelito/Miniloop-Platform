import os
from datetime import datetime, timedelta, timezone
from decimal import Decimal

import pytest
from fastapi import HTTPException
from sqlalchemy import create_engine
from sqlalchemy.orm import Session

import models.pedido
import models.pedido_item
import models.invitacion_consorcio
import models.comunicado
import models.unidad
import models.gasto
import models.comprobante_gasto
import models.ingreso
import models.expensa
import models.liquidacion
import models.cobro_suscripcion

from models.consorcio import Consorcio
from models.plan import Plan
from models.suscripcion import Suscripcion

from services.suscripcion_service import SuscripcionService


# =========================
# BASE DE DATOS DE PRUEBAS
# =========================

@pytest.fixture
def db():

    url = os.getenv("TEST_DATABASE_URL")

    if not url:
        pytest.skip("Base de datos de integración no configurada")

    engine = create_engine(url)

    if (
        engine.dialect.name != "postgresql"
        or engine.url.database != "miniloop_test"
    ):
        engine.dispose()
        pytest.fail("Se requiere PostgreSQL miniloop_test")

    tablas = [
        Consorcio.__table__,
        Plan.__table__,
        Suscripcion.__table__
    ]

    try:
        with engine.connect() as conexion:

            transaccion = conexion.begin()

            try:
                Consorcio.metadata.create_all(
                    bind=conexion,
                    tables=tablas
                )

                with Session(bind=conexion) as session:
                    yield session

            finally:
                transaccion.rollback()

    finally:
        engine.dispose()


# =========================
# DATOS DE PRUEBA
# =========================

@pytest.fixture
def escenario(db):

    consorcio = Consorcio(
        nombre="Consorcio de integración",
        direccion="Dirección de prueba",
        estado="ACTIVO"
    )

    plan = Plan(
        codigo="integracion_test",
        nombre="Plan de prueba",
        precio_mensual=Decimal("120000.00"),
        moneda="ARS",
        limite_unidades=12,
        activo=True
    )

    db.add_all([consorcio, plan])
    db.flush()

    return consorcio, plan


# =========================
# VALIDAR ACCESO COMERCIAL
# =========================

@pytest.mark.parametrize(
    "estado, inicio, vencimiento, permitido",
    [
        ("ACTIVA", -1, 30, True),
        ("PENDIENTE", None, None, False),
        ("VENCIDA", -30, -1, False),
        ("CANCELADA", -1, 30, False),
        ("ACTIVA", -30, -1, False),
        ("ACTIVA", 1, 30, False),
        (None, None, None, False)
    ],
    ids=[
        "activa_vigente",
        "pendiente",
        "vencida",
        "cancelada",
        "activa_expirada",
        "inicio_futuro",
        "inexistente"
    ]
)
def test_acceso_comercial_postgresql(
    db,
    escenario,
    estado,
    inicio,
    vencimiento,
    permitido
):

    consorcio, plan = escenario

    ahora = datetime.now(timezone.utc)

    if estado is not None:

        suscripcion = Suscripcion(
            consorcio_id=consorcio.id,
            plan_id=plan.id,
            estado=estado,
            precio_contratado=plan.precio_mensual,
            moneda="ARS",
            fecha_inicio=(
                ahora + timedelta(days=inicio)
                if inicio is not None
                else None
            ),
            fecha_vencimiento=(
                ahora + timedelta(days=vencimiento)
                if vencimiento is not None
                else None
            )
        )

        db.add(suscripcion)
        db.flush()

    service = SuscripcionService(db)

    if permitido:

        resultado = service.validar_acceso(
            consorcio.id
        )

        assert resultado.id == suscripcion.id
        assert resultado.estado == "ACTIVA"

    else:

        with pytest.raises(HTTPException) as error:

            service.validar_acceso(
                consorcio.id
            )

        assert error.value.status_code == 402