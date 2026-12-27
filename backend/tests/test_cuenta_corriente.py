from datetime import date
from decimal import Decimal
from unittest.mock import patch

import pytest
from fastapi import FastAPI, HTTPException
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import Session
from sqlalchemy.pool import StaticPool

import models.pedido
import models.pedido_item
from controllers.cuenta_corriente_controller import router
from database import get_db
from dependencies.auth_dependency import get_current_user
from models.auditoria_admin import AuditoriaAdmin
from models.consorcio import Consorcio
from models.expensa import Expensa
from models.ingreso import Ingreso
from models.recargo_expensa import RecargoExpensa
from models.comprobante_expensa import ComprobanteExpensa
from models.liquidacion import Liquidacion
from models.unidad import Unidad
from models.usuario import Usuario
from models.usuario_consorcio import UsuarioConsorcio
from services.cuenta_corriente_service import CuentaCorrienteService


@pytest.fixture
def db():
    engine = create_engine("sqlite:///:memory:", poolclass=StaticPool,
                           connect_args={"check_same_thread": False})
    Consorcio.metadata.create_all(engine, tables=[
        model.__table__ for model in (Consorcio, Usuario, Unidad, UsuarioConsorcio, Liquidacion, Expensa, RecargoExpensa, Ingreso, ComprobanteExpensa, AuditoriaAdmin)
    ])
    try:
        with Session(engine) as session, patch("services.cuenta_corriente_service.SuscripcionService"):
            session.add_all([Consorcio(id=i, nombre=f"Consorcio {i}", direccion="Prueba") for i in (1, 2)])
            session.add_all([Usuario(id=i, nombre=f"Miembro {i}", email=f"m{i}@example.com",
                                     password_hash="ficticio") for i in range(1, 6)])
            session.add_all([Unidad(id=i, consorcio_id=1 if i < 4 else 2, identificador=f"{i} A")
                             for i in range(1, 5)])
            session.add_all([
                UsuarioConsorcio(usuario_id=1, consorcio_id=1, rol="ADMINISTRADOR"),
                UsuarioConsorcio(usuario_id=2, consorcio_id=1, rol="MIEMBRO", unidad_id=1),
                UsuarioConsorcio(usuario_id=3, consorcio_id=1, rol="MIEMBRO", unidad_id=2),
                UsuarioConsorcio(usuario_id=4, consorcio_id=2, rol="MIEMBRO", unidad_id=4),
                UsuarioConsorcio(usuario_id=5, consorcio_id=1, rol="MIEMBRO"),
            ])
            session.add_all([
                Expensa(id=1, unidad_id=1, mes=12, anio=2025, monto=Decimal("100.55"), estado="PENDIENTE"),
                Expensa(id=2, unidad_id=1, mes=1, anio=2026, monto=Decimal("200.25"), estado="PENDIENTE"),
                Expensa(id=3, unidad_id=1, mes=2, anio=2026, monto=Decimal("50.10"),
                        estado="PAGADA", fecha_pago=date(2026, 2, 4)),
                Expensa(id=4, unidad_id=2, mes=1, anio=2026, monto=Decimal("20"), estado="PENDIENTE"),
                Expensa(id=5, unidad_id=4, mes=1, anio=2026, monto=Decimal("999"), estado="PENDIENTE"),
            ])
            session.commit()
            yield session
    finally:
        engine.dispose()


def test_admin_totales_de_todos_los_periodos_sin_duplicados(db):
    r = CuentaCorrienteService(db).listar(1, 1)
    assert r.es_administrador
    assert r.total_pendiente == Decimal("320.80")
    assert r.total_pagado == Decimal("50.10")
    assert r.unidades_con_deuda == 2
    assert [u.unidad_id for u in r.unidades] == [1, 2, 3]
    assert r.unidades[0].saldo_pendiente == Decimal("300.80")
    assert r.unidades[0].miembros == ["Miembro 2"]
    assert r.unidades[2].total_emitido == Decimal("0")


def test_detalle_conserva_importes_y_pagos_originales(db):
    r = CuentaCorrienteService(db).detalle(1, 1, 1)
    assert r.total_emitido == Decimal("350.90")
    assert r.saldo_pendiente == Decimal("300.80")
    assert r.expensas_pendientes == 2
    assert [e.id for e in r.expensas] == [3, 2, 1]
    assert r.expensas[0].fecha_pago == date(2026, 2, 4)
    assert db.get(Expensa, 1).monto == Decimal("100.55")
    assert not db.dirty


def test_pago_registrado_reduce_saldo_sin_modificar_capital(db):
    expensa = db.get(Expensa, 1)
    expensa.estado = "PAGADA"
    expensa.fecha_pago = date(2026, 3, 1)
    db.commit()
    service = CuentaCorrienteService(db)
    detalle = service.detalle(1, 1, 2)
    assert detalle.saldo_pendiente == Decimal("200.25")
    assert detalle.total_pagado == Decimal("150.65")
    assert detalle.total_emitido == Decimal("350.90")
    assert service.listar(1, 2).total_pendiente == detalle.saldo_pendiente


def test_miembro_solo_ve_su_unidad_y_no_nombres(db):
    service = CuentaCorrienteService(db)
    r = service.listar(1, 2)
    assert not r.es_administrador
    assert [u.unidad_id for u in r.unidades] == [1]
    assert r.unidades[0].miembros == []
    assert service.detalle(1, 1, 2).miembros == []
    with pytest.raises(HTTPException) as error:
        service.detalle(1, 2, 2)
    assert error.value.status_code == 403


def test_aislamiento_entre_consorcios(db):
    service = CuentaCorrienteService(db)
    with pytest.raises(HTTPException) as error:
        service.listar(1, 4)
    assert error.value.status_code == 403
    with pytest.raises(HTTPException) as error:
        service.detalle(1, 4, 1)
    assert error.value.status_code == 404
    with pytest.raises(HTTPException) as error:
        service.detalle(1, 1, 4)
    assert error.value.status_code == 403


def test_miembro_sin_unidad_no_ve_datos(db):
    service = CuentaCorrienteService(db)
    r = service.listar(1, 5)
    assert r.unidades == []
    assert r.total_pendiente == 0
    with pytest.raises(HTTPException) as error:
        service.detalle(1, 1, 5)
    assert error.value.status_code == 403


def test_suscripcion_no_vigente_impide_acceso(db):
    with patch("services.cuenta_corriente_service.SuscripcionService") as suscripciones:
        suscripciones.return_value.validar_acceso.side_effect = HTTPException(403, "Sin suscripción")
        with pytest.raises(HTTPException):
            CuentaCorrienteService(db).listar(1, 1)
        with pytest.raises(HTTPException):
            CuentaCorrienteService(db).detalle(1, 1, 2)


def test_api_serializa_decimales_y_no_almacena_datos_privados(db):
    app = FastAPI()
    app.include_router(router)
    app.dependency_overrides[get_db] = lambda: db
    usuario = db.get(Usuario, 2)
    app.dependency_overrides[get_current_user] = lambda: usuario
    with TestClient(app) as client:
        base = "/consorcios/1/cuentas-corrientes"
        lista, detalle = client.get(base), client.get(f"{base}/1")
        assert client.get(f"{base}/2").status_code == 403
    for r in (lista, detalle):
        assert r.status_code == 200
        assert r.headers["Cache-Control"] == "private, no-store"
    assert lista.json()["total_pendiente"] == "300.80"
    assert detalle.json()["saldo_pendiente"] == "300.80"


from uuid import uuid4
from schemas.cuenta_corriente import VencimientoRequest, RecargoRequest, PagoCuentaRequest, AnulacionRequest
from services.cobranzas_service import CobranzasService
from services.cuenta_corriente_pdf import render_cuenta
from models.ingreso import Ingreso
from sqlalchemy import select


def test_vencimiento_explicito_no_sobrescribe_ni_adivina(db):
    service = CobranzasService(db)
    assert service.vencimiento(1, 1, VencimientoRequest(mes=1, anio=2026, fecha=date(2026, 1, 10))) == {"actualizadas": 2}
    assert service.vencimiento(1, 1, VencimientoRequest(mes=1, anio=2026, fecha=date(2026, 1, 20))) == {"actualizadas": 0}
    assert db.get(Expensa, 2).fecha_vencimiento == date(2026, 1, 10)
    assert db.get(Expensa, 5).fecha_vencimiento is None
    assert db.get(Expensa, 1).fecha_vencimiento is None


def test_recargo_preview_aplicacion_no_compuesta_ni_duplicada(db):
    service = CobranzasService(db)
    service.vencimiento(1, 1, VencimientoRequest(mes=1, anio=2026, fecha=date(2026, 1, 10)))
    datos = RecargoRequest(unidades=[1,2], tipo="INTERES", porcentaje="5", motivo="Reglamento de prueba")
    with patch("services.cobranzas_service.hoy_local", return_value=date(2026, 3, 20)):
        previa = service.recargos(1,1,datos)
        assert Decimal(previa["total"]) == Decimal("11.01")
        assert previa["cantidad"] == 2
        assert db.scalars(select(RecargoExpensa)).all() == []
        with pytest.raises(HTTPException) as error:
            service.recargos(1,1,datos.model_copy(update={"total_confirmado":Decimal("10"), "huella_previa": previa["huella_previa"]}), True)
        assert error.value.status_code == 409
        service.recargos(1,1,datos.model_copy(update={"total_confirmado":Decimal("11.01"), "huella_previa": previa["huella_previa"]}), True)
        assert service.recargos(1,1,datos)["cantidad"] == 0
        assert db.scalars(select(Ingreso)).all() == []
    with patch("services.cobranzas_service.hoy_local", return_value=date(2026, 4, 20)):
        assert Decimal(service.recargos(1,1,datos)["total"]) == Decimal("11.01")
    detalle = service.detalle(1,1,2)
    assert detalle.saldo_pendiente == Decimal("300.80")
    assert detalle.recargos_pendientes == Decimal("10.01")
    assert detalle.saldo_total == Decimal("310.81")


def test_expensas_sin_vencimiento_y_en_plazo_no_generan_recargos(db):
    service = CobranzasService(db)
    service.vencimiento(1,1,VencimientoRequest(mes=1,anio=2026,fecha=date(2026,3,20)))
    datos = RecargoRequest(unidades=[1,2],tipo="INTERES",porcentaje="5",motivo="Reglamento de prueba")
    with patch("services.cobranzas_service.hoy_local", return_value=date(2026,3,20)):
        assert service.recargos(1,1,datos)["cantidad"] == 0
    with pytest.raises(HTTPException) as error:
        service.recargos(1,1,datos.model_copy(update={"unidades":[1,4]}))
    assert error.value.status_code == 404


def test_cobro_parcial_y_reintento_idempotente(db):
    service = CobranzasService(db)
    pago = PagoCuentaRequest(importe="50.25",operacion_id=uuid4())
    primero = service.pagar(1,1,2,pago)
    assert service.pagar(1,1,2,pago) == primero
    evento = db.scalars(select(AuditoriaAdmin)).one()
    assert (evento.accion, evento.objeto_id, evento.actor_id, evento.consorcio_id) == (
        "COBRO_CAPITAL_REGISTRADO", primero["ingreso_id"], 1, 1)
    expensa = db.get(Expensa,2)
    assert expensa.estado == "PENDIENTE"
    assert expensa.capital_pendiente == Decimal("150.00")
    assert len(db.scalars(select(Ingreso)).all()) == 1
    assert service.detalle(1,1,2).saldo_pendiente == Decimal("250.55")
    with pytest.raises(HTTPException) as error:
        service.pagar(1,1,2,PagoCuentaRequest(importe="150.01",operacion_id=uuid4()))
    assert error.value.status_code == 422
    service.pagar(1,1,2,PagoCuentaRequest(importe="150.00",operacion_id=uuid4()))
    assert expensa.estado == "PAGADA"
    assert expensa.fecha_pago is not None
    assert sum(i.monto for i in db.scalars(select(Ingreso)).all()) == Decimal("200.25")


def test_recargo_cobro_y_correccion_con_historial(db):
    service = CobranzasService(db)
    service.vencimiento(1,1,VencimientoRequest(mes=1,anio=2026,fecha=date(2026,1,10)))
    datos = RecargoRequest(unidades=[1,2],tipo="MULTA",porcentaje="10",motivo="Acta de prueba")
    with patch("services.cobranzas_service.hoy_local", return_value=date(2026,3,20)):
        previa = service.recargos(1,1,datos)
        service.recargos(1,1,datos.model_copy(update={"total_confirmado":Decimal(previa["total"]), "huella_previa": previa["huella_previa"]}),True)
    r1,r2 = db.scalars(select(RecargoExpensa).order_by(RecargoExpensa.id)).all()
    service.pagar(1,1,r1.id,PagoCuentaRequest(importe="5.00",operacion_id=uuid4()),True)
    with pytest.raises(HTTPException):
        service.anular(1,1,r1.id,AnulacionRequest(motivo="Error documentado"))
    service.anular(1,1,r2.id,AnulacionRequest(motivo="Error documentado"))
    assert db.get(RecargoExpensa,r2.id).anulado_en is not None
    assert service.detalle(1,2,3).recargos_pendientes == 0
    assert db.scalars(select(Ingreso)).one().tipo == "RECARGO"
    assert service.detalle(1,1,2).recargos_pendientes == r1.monto-Decimal("5.00")


def test_mutaciones_exclusivas_del_administrador(db):
    service = CobranzasService(db)
    acciones = [
        lambda:service.vencimiento(1,2,VencimientoRequest(mes=1,anio=2026,fecha=date(2026,1,10))),
        lambda:service.recargos(1,2,RecargoRequest(unidades=[1],tipo="INTERES",porcentaje="5",motivo="Prueba")),
        lambda:service.pagar(1,2,2,PagoCuentaRequest(importe="10",operacion_id=uuid4())),
        lambda:service.anular(1,2,1,AnulacionRequest(motivo="Prueba")),
    ]
    for accion in acciones:
        with pytest.raises(HTTPException) as exc:
            accion()
        assert exc.value.status_code == 403


def test_pdf_propio_y_permiso(db):
    app=FastAPI()
    app.include_router(router)
    app.dependency_overrides[get_db]=lambda: db
    usuario=db.get(Usuario,2)
    app.dependency_overrides[get_current_user]=lambda:usuario
    with TestClient(app) as client:
        r=client.get("/consorcios/1/cuentas-corrientes/1/pdf")
        assert r.status_code == 200
        assert r.content.startswith(b"%PDF-")
        assert r.headers["Cache-Control"] == "private, no-store"
        assert client.get("/consorcios/1/cuentas-corrientes/2/pdf").status_code == 403


def test_pago_habitual_remanente_no_duplica_abonos(db):
    from services.expensa_service import ExpensaService
    CobranzasService(db).pagar(1,1,2,PagoCuentaRequest(importe="50.25",operacion_id=uuid4()))
    with patch("services.expensa_service.SuscripcionService"):
        ExpensaService(db).registrar_pago(1,2,db.get(Usuario,1))
    assert db.get(Expensa,2).estado == "PAGADA"
    assert sum(i.monto for i in db.scalars(select(Ingreso)).all()) == Decimal("200.25")


def test_previa_rechaza_cambio_de_expensas_con_el_mismo_total(db):
    service = CobranzasService(db)
    # Dos deudas iguales: primero solo vence la expensa 2.
    db.get(Expensa, 2).monto = Decimal("20")
    db.get(Expensa, 2).fecha_vencimiento = date(2026, 1, 10)
    db.commit()
    datos = RecargoRequest(unidades=[1, 2], tipo="INTERES", porcentaje="5", motivo="Prueba de saldos")
    with patch("services.cobranzas_service.hoy_local", return_value=date(2026, 3, 20)):
        previa = service.recargos(1, 1, datos)
        # Se paga la primera y se registra un vencimiento de la segunda.
        service.pagar(1, 1, 2, PagoCuentaRequest(importe="20", operacion_id=uuid4()))
        service.vencimiento(1, 1, VencimientoRequest(mes=1, anio=2026, fecha=date(2026, 1, 10)))
        nueva = service.recargos(1, 1, datos)
        assert previa["total"] == nueva["total"] == "1.00"
        assert previa["huella_previa"] != nueva["huella_previa"]
        with pytest.raises(HTTPException) as exc:
            service.recargos(1, 1, datos.model_copy(update={
                "total_confirmado": Decimal(previa["total"]),
                "huella_previa": previa["huella_previa"],
            }), True)
        assert exc.value.status_code == 409
        assert db.scalars(select(RecargoExpensa)).all() == []
        service.recargos(1, 1, datos.model_copy(update={
            "total_confirmado": Decimal(nueva["total"]),
            "huella_previa": nueva["huella_previa"],
        }), True)
        assert db.scalars(select(RecargoExpensa)).one().expensa_id == 4


def test_previa_no_puede_confirmarse_en_otro_mes_ni_sin_huella(db):
    service = CobranzasService(db)
    service.vencimiento(1, 1, VencimientoRequest(mes=1, anio=2026, fecha=date(2026, 1, 10)))
    datos = RecargoRequest(unidades=[1], tipo="INTERES", porcentaje="5", motivo="Prueba de período")
    with patch("services.cobranzas_service.hoy_local", return_value=date(2026, 3, 31)):
        previa = service.recargos(1, 1, datos)
        with pytest.raises(HTTPException) as exc:
            service.recargos(1, 1, datos.model_copy(update={"total_confirmado": Decimal(previa["total"])}), True)
        assert exc.value.status_code == 409
    with patch("services.cobranzas_service.hoy_local", return_value=date(2026, 4, 1)):
        with pytest.raises(HTTPException) as exc:
            service.recargos(1, 1, datos.model_copy(update={
                "total_confirmado": Decimal(previa["total"]),
                "huella_previa": previa["huella_previa"],
            }), True)
        assert exc.value.status_code == 409
        assert db.scalars(select(RecargoExpensa)).all() == []


def test_api_previa_confirmacion_y_pdf_con_recargo(db):
    app = FastAPI()
    app.include_router(router)
    app.dependency_overrides[get_db] = lambda: db
    usuario = db.get(Usuario, 1)
    app.dependency_overrides[get_current_user] = lambda: usuario
    with TestClient(app) as client, patch("services.cobranzas_service.hoy_local", return_value=date(2026, 3, 20)):
        base = "/consorcios/1/cuentas-corrientes"
        assert client.post(f"{base}/vencimientos", json={
            "mes": 1, "anio": 2026, "fecha": "2026-01-10",
        }).status_code == 200
        datos = {"unidades": [1], "tipo": "INTERES", "porcentaje": "5", "motivo": "Prueba de confirmación"}
        respuesta = client.post(f"{base}/recargos/vista-previa", json=datos)
        assert respuesta.status_code == 200
        previa = respuesta.json()
        assert previa["detalle"][0]["mes"] == 1
        assert previa["detalle"][0]["anio"] == 2026
        assert client.post(f"{base}/recargos", json={**datos, "total_confirmado": previa["total"]}).status_code == 409
        aplicada = client.post(f"{base}/recargos", json={
            **datos, "total_confirmado": previa["total"], "huella_previa": previa["huella_previa"],
        })
        assert aplicada.status_code == 200
        assert db.scalars(select(RecargoExpensa)).one().monto == Decimal("10.01")
        assert client.get(f"{base}/1/pdf").content.startswith(b"%PDF-")


def test_api_periodos_sin_fecha_solo_admin_y_sin_cruzar_consorcios(db):
    db.add(Expensa(unidad_id=3, mes=None, anio=None, monto=Decimal("25"), estado="PENDIENTE"))
    db.commit()
    app = FastAPI()
    app.include_router(router)
    app.dependency_overrides[get_db] = lambda: db
    usuario = db.get(Usuario, 1)
    app.dependency_overrides[get_current_user] = lambda: usuario
    base = "/consorcios/1/cuentas-corrientes"
    with TestClient(app) as client:
        r = client.get(f"{base}/vencimientos-pendientes")
        assert r.status_code == 200
        assert r.headers["Cache-Control"] == "private, no-store"
        assert r.json() == {"periodos": [
            {"anio": 2026, "mes": 1, "cantidad": 2},
            {"anio": 2025, "mes": 12, "cantidad": 1},
        ], "sin_periodo": 1}
        assert db.get(Expensa, 2).fecha_vencimiento is None
        assert client.get("/consorcios/2/cuentas-corrientes/vencimientos-pendientes").status_code == 403
        usuario = db.get(Usuario, 2)
        assert client.get(f"{base}/vencimientos-pendientes").status_code == 403
        usuario = db.get(Usuario, 1)
        assert client.post(f"{base}/vencimientos", json={
            "mes": 1, "anio": 2026, "fecha": "2026-01-10",
        }).json() == {"actualizadas": 2}
        assert client.get(f"{base}/vencimientos-pendientes").json() == {
            "periodos": [{"anio": 2025, "mes": 12, "cantidad": 1}], "sin_periodo": 1,
        }
        assert db.get(Expensa, 5).fecha_vencimiento is None


def test_cobro_y_auditoria_atomicamente(db, monkeypatch):
    def fallo(*args):
        raise RuntimeError("Fallo de auditoría simulado")
    monkeypatch.setattr("services.cobranzas_service.registrar_accion_consorcio", fallo)
    with pytest.raises(RuntimeError, match="Fallo de auditoría"):
        CobranzasService(db).pagar(1, 1, 2, PagoCuentaRequest(importe="50", operacion_id=uuid4()))
    assert db.get(Expensa, 2).capital_pendiente == Decimal("200.25")
    assert db.scalars(select(Ingreso)).all() == []
    assert db.scalars(select(AuditoriaAdmin)).all() == []
