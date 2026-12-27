"""Support privacy, independent order lifecycle and transactional notifications."""
import importlib.util
import os
from pathlib import Path
from uuid import uuid4
import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, select, text
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session
from sqlalchemy.pool import StaticPool
from alembic.migration import MigrationContext
from alembic.operations import Operations
from main import app as _app
from database import Base,get_db
from dependencies.auth_dependency import get_current_user
from controllers.reclamo_pedido_controller import router
from models.usuario import Usuario
from models.usuario_comercio import UsuarioComercio
from models.comercio import Comercio
from models.pedido import Pedido
from models.reclamo_pedido import ReclamoPedido
from models.auditoria_admin import AuditoriaAdmin
from models.notificacion import Notificacion
from services.notificacion_service import historial
from services.actividad_service import listar_actividad


@pytest.fixture
def entorno():
    engine=create_engine("sqlite://",poolclass=StaticPool,connect_args={"check_same_thread":False})
    Base.metadata.create_all(engine)
    with Session(engine) as db:
        db.add_all([Usuario(id=i,nombre="Prueba",email=f"soporte{i}@example.test",password_hash="test",
            rol_global="SUPER_ADMIN" if i in (1,6) else "USUARIO",estado="INACTIVO" if i==6 else "ACTIVO") for i in range(1,7)])
        db.add(Comercio(id=1,nombre="Negocio",categoria="Prueba",direccion="Ficticia"))
        db.add_all([UsuarioComercio(usuario_id=3,comercio_id=1,rol="PROPIETARIO"),
                    UsuarioComercio(usuario_id=5,comercio_id=1,rol="EMPLEADO")])
        db.add_all([Pedido(id=1,usuario_id=2,comercio_id=1,estado="ENTREGADO",tipo_entrega="RETIRO",total=100),
                    Pedido(id=2,usuario_id=2,comercio_id=1,estado="LISTO",tipo_entrega="DELIVERY",total=100)])
        db.commit()
        app=FastAPI();app.include_router(router)
        app.dependency_overrides[get_db]=lambda:db
        actor=[2]
        app.dependency_overrides[get_current_user]=lambda:db.get(Usuario,actor[0])
        with TestClient(app) as client:
            yield db,client,actor
    engine.dispose()


def alta(c,pedido=1,rol="CLIENTE",motivo="PEDIDO_INCORRECTO",descripcion="Detalle privado ficticio"):
    return c.post(f"/pedidos/{pedido}/reclamos",json=dict(rol=rol,motivo=motivo,descripcion=descripcion))


def test_reclamos_privados_y_deduplicados(entorno):
    db,c,actor=entorno
    r=alta(c);assert r.status_code==201
    assert r.headers["Cache-Control"]=="private, no-store"
    id=r.json()["id"]
    assert alta(c).json()["id"]==id
    assert alta(c,descripcion="Diferente").status_code==409
    assert alta(c,pedido=2).status_code==201
    assert alta(c,rol="COMERCIO",motivo="OTRO").status_code==404
    assert alta(c,pedido=999).status_code==404
    assert c.get("/admin/soporte").status_code==403
    assert c.patch(f"/admin/soporte/{id}",json={"accion":"RESOLVER","respuesta":"No autorizado"}).status_code==403
    actor[0]=3
    assert c.get("/pedidos/1/reclamos?rol=COMERCIO").json()["items"]==[]
    assert alta(c,rol="COMERCIO",motivo="PROBLEMA_CON_PEDIDO").status_code==201
    assert c.get("/pedidos/1/reclamos?rol=CLIENTE").status_code==404
    for uid in (4,5):
        actor[0]=uid
        assert c.get("/pedidos/1/reclamos?rol=COMERCIO").status_code==404
        assert alta(c).status_code==404
    actor[0]=1
    data=c.get("/admin/soporte").json()
    assert data["conteos"]=={"ABIERTA":3} and data["total"]==3
    assert len(c.get("/admin/soporte?pedido_id=1").json()["items"])==2
    assert {n.usuario_id for n in db.scalars(select(Notificacion))}=={1}
    assert "Detalle privado" not in str(historial(db,1))


def test_resolucion_no_cambia_pedido_y_avisa_solo_al_reportante(entorno):
    db,c,actor=entorno
    id=alta(c).json()["id"]
    actor[0]=1
    assert any(i["clave"]==f"reclamo-admin:{id}" for i in listar_actividad(db,1)["items"])
    assert c.patch(f"/admin/soporte/{id}",json={"accion":"REVISAR"}).json()["estado"]=="EN_REVISION"
    assert c.patch(f"/admin/soporte/{id}",json={"accion":"REVISAR"}).status_code==409
    assert c.patch(f"/admin/soporte/{id}",json={"accion":"RESOLVER","respuesta":"   "}).status_code==400
    assert c.patch(f"/admin/soporte/{id}",json={"accion":"RESOLVER","respuesta":"Respuesta privada"}).json()["estado"]=="RESUELTA"
    assert c.patch(f"/admin/soporte/{id}",json={"accion":"RESOLVER","respuesta":"Otra"}).status_code==409
    eventos=list(db.scalars(select(AuditoriaAdmin).order_by(AuditoriaAdmin.id)))
    assert [(e.actor_id,e.accion,e.objeto_id) for e in eventos]==[(1,"SOPORTE_REVISAR",id),(1,"SOPORTE_RESOLVER",id)]
    assert db.get(Pedido,1).estado=="ENTREGADO"
    assert not any(i["clave"]==f"reclamo-admin:{id}" for i in listar_actividad(db,1)["items"])
    actor[0]=2
    caso=c.get("/pedidos/1/reclamos").json()["items"][0]
    assert caso["respuesta"]=="Respuesta privada" and "resuelto_por_id" not in caso
    assert historial(db,2)["sin_leer"]==2 and "Respuesta privada" not in str(historial(db,2))
    assert alta(c).json()["id"]!=id


def test_revocacion_propietario_oculta_historial(entorno):
    db,c,actor=entorno
    actor[0]=3
    id=alta(c,rol="COMERCIO",motivo="OTRO").json()["id"]
    actor[0]=1
    assert c.patch(f"/admin/soporte/{id}",json={"accion":"REVISAR"}).status_code==200
    assert historial(db,3)["sin_leer"]==1
    m=db.scalar(select(UsuarioComercio).where(UsuarioComercio.usuario_id==3))
    db.delete(m);db.commit()
    actor[0]=3
    assert c.get("/pedidos/1/reclamos?rol=COMERCIO").status_code==404
    assert historial(db,3)["sin_leer"]==0
    actor[0]=1
    assert c.patch(f"/admin/soporte/{id}",json={"accion":"RESOLVER","respuesta":"Atendido"}).status_code==200
    assert db.scalar(select(ReclamoPedido.estado).where(ReclamoPedido.id==id))=="RESUELTA"
    assert len(db.scalars(select(Notificacion).where(Notificacion.usuario_id==3)).all())==1


def test_migracion_reclamos_postgresql():
    url=os.getenv("TEST_DATABASE_URL")
    if not url:pytest.skip("PostgreSQL de integración no configurado")
    engine=create_engine(url)
    assert engine.dialect.name=="postgresql" and engine.url.database=="miniloop_test"
    spec=importlib.util.spec_from_file_location("migracion_reclamos",Path(__file__).resolve().parents[1]/"alembic/versions/f71a2c9e840b_order_support.py")
    migration=importlib.util.module_from_spec(spec);spec.loader.exec_module(migration)
    with engine.connect() as c:
        tx=c.begin()
        try:
            schema="mreclamos_"+uuid4().hex
            c.execute(text(f"CREATE SCHEMA {schema}"))
            c.execute(text(f"SET LOCAL search_path TO {schema}"))
            c.execute(text("CREATE TABLE usuarios (id integer PRIMARY KEY)"))
            c.execute(text("CREATE TABLE pedidos (id integer PRIMARY KEY)"))
            c.execute(text("INSERT INTO usuarios VALUES (1)"))
            c.execute(text("INSERT INTO pedidos VALUES (1)"))
            with Operations.context(MigrationContext.configure(c)):migration.upgrade()
            inset=text("INSERT INTO reclamos_pedido(pedido_id,reportante_id,rol_reportante,motivo,descripcion) VALUES (1,1,'CLIENTE','OTRO','Prueba')")
            c.execute(inset)
            with pytest.raises(IntegrityError),c.begin_nested():c.execute(inset)
            c.execute(text("UPDATE reclamos_pedido SET estado='RESUELTA'"))
            c.execute(inset)
            assert c.scalar(text("SELECT count(*) FROM reclamos_pedido"))==2
            with Operations.context(MigrationContext.configure(c)):
                with pytest.raises(RuntimeError):migration.downgrade()
            c.execute(text("DELETE FROM reclamos_pedido"))
            with Operations.context(MigrationContext.configure(c)):migration.downgrade()
            assert c.scalar(text("SELECT count(*) FROM pedidos"))==1
        finally:tx.rollback()
    engine.dispose()
