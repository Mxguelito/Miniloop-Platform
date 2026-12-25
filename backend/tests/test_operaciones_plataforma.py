"""Read-only operator signals with precise clocks and private allowlists."""
from datetime import UTC, datetime, timedelta
import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import Session
from sqlalchemy.pool import StaticPool
from main import app as _app
from database import Base,get_db
from dependencies.auth_dependency import get_current_user
from controllers.control_plataforma_controller import router
from models.usuario import Usuario
from models.zona import Zona
from models.comercio import Comercio
from models.producto import Producto
from models.pedido import Pedido
from models.entrega import Entrega
from models.repartidor import Repartidor
from models.incidencia_entrega import IncidenciaEntrega
from models.reclamo_pedido import ReclamoPedido
from services.operaciones_plataforma_service import consultar_operaciones,resumen_calidad

AHORA=datetime(2026,12,24,12,tzinfo=UTC)
def antes(n):return AHORA-timedelta(minutes=n)

@pytest.fixture
def db():
    engine=create_engine("sqlite://",poolclass=StaticPool,connect_args={"check_same_thread":False})
    Base.metadata.create_all(engine)
    with Session(engine) as s:
        s.add_all([Usuario(id=i,nombre="Privado",email=f"ops{i}@example.test",password_hash="SECRETO",
            rol_global="SUPER_ADMIN" if i==1 else "USUARIO",estado="INACTIVO" if i==5 else "ACTIVO") for i in range(1,6)])
        s.add_all([Zona(id=1,nombre="Zona A"),Zona(id=2,nombre="Zona B"),Zona(id=3,nombre="Inactiva",estado="INACTIVA")])
        s.add_all([Comercio(id=i,nombre=f"Negocio {i}",categoria="Prueba",direccion="DOMICILIO PRIVADO",
            zona_id=z,disponibilidad_pedidos="RECIBIENDO_PEDIDOS" if i!=3 else "PAUSADO") for i,z in [(1,1),(2,2),(3,None),(4,3)]])
        s.add_all([Producto(id=1,comercio_id=1,nombre="Disponible",precio=10,stock=2),
            Producto(id=2,comercio_id=2,nombre="Agotado",precio=10,stock=0),
            Producto(id=3,comercio_id=2,nombre="Inactivo",precio=10,stock=3,estado="INACTIVO")])
        for i,estado,minutos,comercio in [(1,"PENDIENTE",10,1),(2,"PENDIENTE",9,1),(3,"PREPARANDO",60,1),
            (4,"LISTO",59,1),(5,"CANCELADO",200,1),(6,"LISTO",40,1),(7,"LISTO",40,1),(8,"LISTO",40,1),
            (9,"LISTO",40,1),(10,"LISTO",40,1),(11,"LISTO",40,1),(12,"LISTO",40,1),(13,"LISTO",40,1),
            (14,"LISTO",40,1),(15,"ENTREGADO",50000,1),(16,"LISTO",40,2),(17,"PENDIENTE",-5,1),
            (18,"ENTREGADO",20,1)]:
            s.add(Pedido(id=i,comercio_id=comercio,usuario_id=2,estado=estado,total=10,fecha_creacion=antes(minutos),tipo_entrega="DELIVERY" if 6<=i<=16 else "RETIRO"))
        s.add_all([Repartidor(id=1,usuario_id=3,zona_id=1,transporte="BICICLETA",disponibilidad="DISPONIBLE"),
                   Repartidor(id=2,usuario_id=4,zona_id=2,transporte="BICICLETA",disponibilidad="OCUPADO"),
                   Repartidor(id=3,usuario_id=5,zona_id=1,transporte="BICICLETA",disponibilidad="DISPONIBLE")])
        for i,estado,extras in [
            (5,"PENDIENTE",{"fecha_publicacion":antes(30)}),
            (6,"PENDIENTE",{"fecha_publicacion":antes(10)}),(7,"PENDIENTE",{"fecha_publicacion":antes(9)}),
            (8,"PENDIENTE",{}),(9,"SIN_REPARTIDOR",{}),
            (10,"ASIGNADA",{"fecha_asignacion":antes(15),"repartidor_id":2}),
            (11,"ASIGNADA",{"fecha_asignacion":antes(29),"repartidor_id":2,"extension_llegada_usada":1}),
            (12,"ASIGNADA",{"fecha_asignacion":antes(30),"repartidor_id":2,"extension_llegada_usada":1}),
            (13,"ESPERANDO_AL_CLIENTE",{"fecha_llegada_cliente":antes(10),"repartidor_id":2}),
            (14,"ESPERANDO_AL_CLIENTE",{"fecha_llegada_cliente":antes(9),"repartidor_id":2}),
            (16,"PENDIENTE",{"fecha_publicacion":antes(10)})]:
            s.add(Entrega(id=i,pedido_id=i,zona_id=2 if i==16 else 1,destino="DOMICILIO PRIVADO",
                estado=estado,fecha_creacion=antes(40),codigo_final="SECRETO",**extras))
        s.add_all([ReclamoPedido(id=1,pedido_id=1,reportante_id=2,rol_reportante="CLIENTE",motivo="OTRO",
                       descripcion="TEXTO PRIVADO",estado="ABIERTA",creado_en=antes(1440)),
                   ReclamoPedido(id=2,pedido_id=3,reportante_id=2,rol_reportante="CLIENTE",motivo="OTRO",
                       descripcion="TEXTO PRIVADO",estado="EN_REVISION",creado_en=antes(1439)),
                   ReclamoPedido(id=3,pedido_id=4,reportante_id=2,rol_reportante="CLIENTE",motivo="PEDIDO_INCORRECTO",
                       descripcion="TEXTO PRIVADO",estado="RESUELTA",creado_en=antes(1500))])
        s.add(IncidenciaEntrega(id=1,entrega_id=13,usuario_id=2,tipo="OTRO",descripcion="TEXTO PRIVADO"))
        s.commit()
        yield s
    engine.dispose()


@pytest.mark.parametrize("tipo,esperado",[
    ("CONFIRMACION",{1}),("PEDIDO_ANTIGUO",{3}),("SIN_REPARTIDOR",{6,9,16}),
    ("LLEGADA_COMERCIO",{10,12}),("ESPERA_CLIENTE",{13}),("RECLAMO_ANTIGUO",{1}),
    ("INCIDENCIAS",{1}),("COMERCIO_SIN_ZONA",{3,4}),("COMERCIO_SIN_CATALOGO",{2,4})])
def test_senales_con_limites_y_conteos(db,tipo,esperado):
    r=consultar_operaciones(db,tipo,1,25,ahora=AHORA)
    assert r["total"]==len(esperado)
    assert {x["id"] for x in r["items"]}==esperado
    assert next(c["cantidad"] for c in r["categorias"] if c["tipo"]==tipo)==r["total"]
    assert "PRIVADO" not in str(r) and "SECRETO" not in str(r)
    assert db.get(Pedido,5).estado=="CANCELADO" and db.get(Entrega,6).estado=="PENDIENTE"


def test_paginacion_zona_y_calidad(db):
    r=consultar_operaciones(db,"SIN_REPARTIDOR",1,1,1,AHORA)
    assert r["total"]==2 and r["items"][0]["id"]==6 and r["items"][0]["minutos"]==10
    assert consultar_operaciones(db,"SIN_REPARTIDOR",2,1,1,AHORA)["items"][0]["id"]==9
    assert consultar_operaciones(db,"SIN_REPARTIDOR",1,25,2,AHORA)["total"]==1
    q=resumen_calidad(db,AHORA)
    assert (q["pedidos"],q["entregados"],q["cancelados"],q["pedidos_con_reclamo"])==(16,1,1,3)
    assert q["motivos"]==[{"motivo":"OTRO","cantidad":2},{"motivo":"PEDIDO_INCORRECTO","cantidad":1}]
    zonas={z["id"]:z for z in q["zonas"]}
    assert (zonas[1]["disponibles"],zonas[1]["buscando"],zonas[1]["sin_repartidor"])==(1,1,2)
    assert zonas[2]["sin_repartidor"]==1


def test_api_permisos_y_registro_exacto(db):
    app=FastAPI();app.include_router(router);app.dependency_overrides[get_db]=lambda:db
    actor=[2];app.dependency_overrides[get_current_user]=lambda:db.get(Usuario,actor[0])
    with TestClient(app) as c:
        assert c.get("/admin/plataforma/operaciones").status_code==403
        assert c.get("/admin/plataforma/calidad").status_code==403
        actor[0]=1
        r=c.get("/admin/plataforma/operaciones?tipo=SIN_REPARTIDOR")
        assert r.status_code==200 and r.headers["Cache-Control"]=="private, no-store"
        assert c.get("/admin/plataforma/calidad").status_code==200
        assert c.get("/admin/plataforma/operaciones?tipo=FALSO").status_code==422
        assert c.get("/admin/plataforma/operaciones?limite=1000").status_code==422
        r=c.get("/admin/plataforma/registros/pedidos?registro_id=6").json()
        assert r["total"]==1 and r["registros"][0]["id"]==6
