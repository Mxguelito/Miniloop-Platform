"""Administrative resolution against disposable SQLAlchemy sessions."""
from decimal import Decimal
import pytest
from fastapi import FastAPI, HTTPException
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, select
from sqlalchemy.orm import Session
from sqlalchemy.pool import StaticPool
from main import app as _app
from database import Base, get_db
from dependencies.auth_dependency import get_current_user
from controllers.entrega_controller import router
from models.usuario import Usuario
from models.zona import Zona
from models.auditoria_admin import AuditoriaAdmin
from models.comercio import Comercio
from models.pedido import Pedido
from models.pedido_item import PedidoItem
from models.producto import Producto
from models.repartidor import Repartidor
from models.entrega import Entrega
from models.incidencia_entrega import IncidenciaEntrega
from models.notificacion import Notificacion
from services.entrega_service import EntregaService
from services.incidencias_delivery import BLOQUEOS, acciones_incidente
from services.notificacion_service import historial
from services.actividad_service import listar_actividad


@pytest.fixture
def db():
    engine = create_engine("sqlite://", poolclass=StaticPool, connect_args={"check_same_thread":False})
    Base.metadata.create_all(engine)
    with Session(engine) as s:
        s.add_all([Usuario(id=i,nombre="Prueba",email=f"test{i}@example.test",password_hash="test",
                  rol_global="SUPER_ADMIN" if i==1 else "USUARIO") for i in range(1,5)])
        s.add(Zona(id=1,nombre="Zona ficticia"))
        s.add(Comercio(id=1,nombre="Negocio ficticio",categoria="Prueba",direccion="Privado",zona_id=1))
        s.add(Producto(id=1,comercio_id=1,nombre="Prueba",precio=10,stock=3))
        s.add(Pedido(id=1,usuario_id=2,comercio_id=1,estado="LISTO",tipo_entrega="DELIVERY",total=100))
        s.add(PedidoItem(pedido_id=1,producto_id=1,cantidad=2,precio_unitario=10,subtotal=20))
        s.add(Repartidor(id=1,usuario_id=3,zona_id=1,transporte="BICICLETA",disponibilidad="OCUPADO"))
        s.add(Entrega(id=1,pedido_id=1,zona_id=1,repartidor_id=1,destino="Privado",estado="BLOQUEADA_CODIGO_FINAL",codigo_final="AAAAAA",intentos_codigo_final=3,costo_delivery=80))
        s.commit()
        yield s
    engine.dispose()


def caso(db,tipo,estado="ABIERTA"):
    i=IncidenciaEntrega(entrega_id=1,usuario_id=2,tipo=tipo,estado=estado)
    db.add(i);db.commit();return i.id


@pytest.mark.parametrize("estado", list(BLOQUEOS))
def test_codigo_bloqueado_no_se_cierra_y_se_regenera(db,estado):
    tipo,restaurado,campo=BLOQUEOS[estado]
    e=db.get(Entrega,1);e.estado=estado
    setattr(e,"codigo_"+campo,"AAAAAA");setattr(e,"intentos_codigo_"+campo,3)
    db.commit();id=caso(db,tipo)
    service=EntregaService(db)
    with pytest.raises(HTTPException) as exc:
        service.resolver_incidencia_admin(id,"CERRAR_SIN_ACCION",1,"Revisión")
    assert exc.value.status_code==409 and db.get(IncidenciaEntrega,id).estado=="ABIERTA"
    service._generar_codigo=lambda:"BBBBBB"
    i=service.resolver_incidencia_admin(id,"REGENERAR_CODIGO",1,"Identidad verificada")
    assert i.resuelto_por_id==1 and i.nota_resolucion=="Identidad verificada" and i.resolucion=="CODIGO_REGENERADO"
    assert e.estado==restaurado and getattr(e,"codigo_"+campo)=="BBBBBB" and getattr(e,"intentos_codigo_"+campo)==0
    with pytest.raises(HTTPException):service.resolver_incidencia_admin(id,"REGENERAR_CODIGO",1,"Reintento")
    eventos=list(db.scalars(select(AuditoriaAdmin)))
    assert [(e.actor_id,e.accion,e.objeto_id) for e in eventos]==[(1,"DELIVERY_CODIGO_REGENERADO",id)]


@pytest.mark.parametrize("accion,stock,bono",[("DEVOLUCION_OK",5,Decimal("20")),("DEVOLUCION_CON_PERDIDA",3,Decimal("0"))])
def test_devolucion_solo_restaura_stock_si_recuperada(db,accion,stock,bono):
    db.get(Entrega,1).estado="DEVOLUCION_CON_PROBLEMA";db.commit()
    id=caso(db,"DEVOLUCION_CON_PROBLEMA")
    service=EntregaService(db)
    with pytest.raises(HTTPException):service.resolver_incidencia_admin(id,"CERRAR_SIN_ACCION",1,"No corresponde")
    service.resolver_incidencia_admin(id,accion,1,"Verificación ficticia")
    assert db.get(Producto,1).stock==stock
    assert db.get(Pedido,1).estado=="CANCELADO" and db.get(Entrega,1).estado=="DEVUELTO"
    assert db.get(Repartidor,1).bono_pendiente==bono
    with pytest.raises(HTTPException):service.resolver_incidencia_admin(id,accion,1,"Reintento")
    assert db.get(Producto,1).stock==stock


def test_recuperar_caso_cerrado_no_reescribe_historia(db):
    id=caso(db,"CODIGO_FINAL_BLOQUEADO","CERRADA")
    service=EntregaService(db)
    nuevo=service.resolver_incidencia_admin(id,"REABRIR_BLOQUEO",1,"Revisado")
    assert nuevo.id!=id and nuevo.usuario_id==1 and f"#{id}" in nuevo.descripcion
    assert db.get(IncidenciaEntrega,id).estado=="CERRADA"
    with pytest.raises(HTTPException):service.resolver_incidencia_admin(id,"REABRIR_BLOQUEO",1,"Reintento")
    assert db.query(IncidenciaEntrega).count()==2


def test_reportes_no_falsifican_bloqueos_ni_duplican_casos(db):
    service=EntregaService(db)
    with pytest.raises(HTTPException):service.reportar_incidencia(1,2,"CODIGO_FINAL_BLOQUEADO","Falso")
    db.rollback()
    with pytest.raises(HTTPException):service.reportar_incidencia(1,4,"OTRO","Ajeno")
    db.rollback()
    i=service.reportar_incidencia(1,2,"OTRO","Reporte")
    assert service.reportar_incidencia(1,2,"OTRO","Reintento").id==i.id
    assert db.query(IncidenciaEntrega).count()==1


def test_bandeja_y_alertas_solo_admin_activo(db):
    id=caso(db,"CODIGO_FINAL_BLOQUEADO")
    app=FastAPI();app.include_router(router);app.dependency_overrides[get_db]=lambda:db
    actor=2
    app.dependency_overrides[get_current_user]=lambda:db.get(Usuario,actor)
    with TestClient(app) as c:
        body={"resolucion":"REGENERAR_CODIGO","nota":"Prueba"}
        assert c.get("/entregas/admin/casos").status_code==403
        assert c.patch(f"/entregas/admin/incidencias/{id}/resolver",json=body).status_code==403
        actor=1
        response=c.get("/entregas/admin/casos?entrega_id=1")
        assert response.status_code==200 and response.headers["Cache-Control"]=="private, no-store"
        assert response.json()["items"][0]["acciones"]==["REGENERAR_CODIGO"]
        assert "AAAAAA" not in response.text and "Privado" not in response.text
        assert c.patch(f"/entregas/admin/incidencias/{id}/resolver",json={"resolucion":"REGENERAR_CODIGO"}).status_code==422
    db.add(Notificacion(usuario_id=1,area="delivery",alcance="plataforma_admin",recurso_id=id,titulo="Incidencia",detalle="Aviso",ruta="/admin/delivery"))
    db.commit()
    assert any(i["clave"]==f"incidencia-admin:{id}" for i in listar_actividad(db,1)["items"])
    assert not any(i["clave"].startswith("incidencia-admin:") for i in listar_actividad(db,2)["items"])
    assert historial(db,1)["sin_leer"]==1
    db.get(Usuario,1).rol_global="USUARIO";db.commit()
    assert historial(db,1)["sin_leer"]==0
    assert not any(i["clave"].startswith("incidencia-admin:") for i in listar_actividad(db,1)["items"])
