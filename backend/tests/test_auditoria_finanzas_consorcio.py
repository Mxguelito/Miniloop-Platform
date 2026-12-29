"""Business mutations and audit records share one transaction."""
from datetime import date
from decimal import Decimal
from importlib import import_module
from pkgutil import iter_modules
from unittest.mock import MagicMock

import pytest
from fastapi import HTTPException
from sqlalchemy import create_engine, select
from sqlalchemy.orm import Session

import models
from database import Base

for modulo in iter_modules(models.__path__):
    import_module(f"models.{modulo.name}")

from models.auditoria_admin import AuditoriaAdmin
from models.consorcio import Consorcio
from models.gasto import Gasto
from models.ingreso import Ingreso
from models.usuario import Usuario
from models.usuario_consorcio import UsuarioConsorcio
from schemas.gasto import GastoCreate
from schemas.ingreso import IngresoCreate
from services.gasto_service import GastoService
from services.ingreso_service import IngresoService
from services.auditoria_admin_service import consultar_auditoria


@pytest.fixture
def escenario():
    engine = create_engine("sqlite://")
    Base.metadata.create_all(engine, tables=[m.__table__ for m in (
        Usuario, Consorcio, Gasto, Ingreso, AuditoriaAdmin, UsuarioConsorcio,
    )])
    try:
        with Session(engine) as db:
            usuario = Usuario(id=1, nombre="Persona ficticia", email="demo@example.test", password_hash="ficticio")
            db.add_all([usuario, Consorcio(id=10, nombre="Edificio ficticio", direccion="Ficticia")])
            db.add(UsuarioConsorcio(usuario_id=1, consorcio_id=10, rol="ADMINISTRADOR"))
            db.commit()
            yield db, usuario
    finally:
        engine.dispose()


@pytest.mark.parametrize("service_cls,schema,model,action,object_type", [
    (GastoService, GastoCreate, Gasto, "GASTO_REGISTRADO", "GASTO"),
    (IngresoService, IngresoCreate, Ingreso, "INGRESO_MANUAL_REGISTRADO", "INGRESO"),
])
def test_movimiento_auditado_atomicamente(escenario, monkeypatch, service_cls, schema, model, action, object_type):
    db, usuario = escenario
    service = service_cls(db)
    service.consorcio_repository = MagicMock()
    service.consorcio_repository.es_administrador.return_value = False
    service.suscripcion_service = MagicMock()
    data = schema(concepto="Concepto privado ficticio", monto=Decimal("1500.75"), fecha=date(2026, 12, 28))
    with pytest.raises(HTTPException) as exc:
        service.crear(10, data, usuario)
    assert exc.value.status_code == 403
    assert db.scalars(select(model)).all() == []
    assert db.scalars(select(AuditoriaAdmin)).all() == []

    service.consorcio_repository.es_administrador.return_value = True
    modulo = import_module(service_cls.__module__)
    original = modulo.registrar_accion_consorcio

    def fallar(*args):
        original(*args)
        db.flush()
        raise RuntimeError("Fallo simulado de auditoría")

    with monkeypatch.context() as m:
        m.setattr(modulo, "registrar_accion_consorcio", fallar)
        with pytest.raises(RuntimeError):
            service.crear(10, data, usuario)
    assert db.scalars(select(model)).all() == []
    assert db.scalars(select(AuditoriaAdmin)).all() == []

    movimiento = service.crear(10, data, usuario)
    assert movimiento.monto == Decimal("1500.75")
    registro = db.scalar(select(AuditoriaAdmin))
    assert (registro.actor_id, registro.accion, registro.objeto_tipo, registro.objeto_id, registro.consorcio_id) == (
        usuario.id, action, object_type, movimiento.id, 10,
    )
    items = consultar_auditoria(db, 25, None, action, 10)["items"]
    assert len(items) == 1
    assert items[0]["actor_rol_consorcio_evento"] == "ADMINISTRADOR"
    assert "Concepto privado" not in str(items)
    assert consultar_auditoria(db, 25, None, action, 999)["items"] == []
