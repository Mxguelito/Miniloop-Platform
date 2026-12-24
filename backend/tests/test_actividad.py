from datetime import UTC, datetime, timedelta
from sqlalchemy import create_engine
from sqlalchemy.orm import Session
from sqlalchemy.pool import StaticPool
from fastapi import FastAPI
from fastapi.testclient import TestClient

from main import app as _app
from database import Base, get_db
from dependencies.auth_dependency import get_current_user
from controllers.actividad_controller import router
from services.actividad_service import listar_actividad
from models.usuario import Usuario
from models.usuario_comercio import UsuarioComercio
from models.usuario_consorcio import UsuarioConsorcio
from models.comercio import Comercio
from models.consorcio import Consorcio
from models.comunicado import Comunicado, LecturaComunicado
from models.solicitud_consorcio import SolicitudConsorcio
from models.expensa import Expensa
from models.unidad import Unidad
from models.plan import Plan
from models.suscripcion import Suscripcion
from models.pedido import Pedido
from models.entrega import Entrega
from models.repartidor import Repartidor
from models.venta_presencial import VentaPresencial
from models.zona import Zona
from models.notificacion import Notificacion, ActividadVista


def test_actividad_privada_y_reacciona_a_estados():
    engine=create_engine("sqlite://",poolclass=StaticPool,connect_args={"check_same_thread":False})
    ahora=datetime.now(UTC)
    try:
        Base.metadata.create_all(engine,tables=[m.__table__ for m in (
            Usuario, UsuarioComercio, UsuarioConsorcio, Comercio, Consorcio, Comunicado, LecturaComunicado,
            SolicitudConsorcio, Expensa, Unidad, Plan, Suscripcion, Pedido, Entrega, Repartidor, VentaPresencial, Zona, Notificacion, ActividadVista
        )])
        with Session(engine) as db:
            db.add_all([Usuario(id=i,nombre=f"Persona {i}",email=f"p{i}@example.test",password_hash="ficticio") for i in range(1,5)])
            db.add_all([Zona(id=1,nombre="Prueba"),Zona(id=2,nombre="Otra")])
            db.add_all([Comercio(id=i,nombre=f"Comercio {i}",categoria="Prueba",direccion="Privada",zona_id=1) for i in (1,2)])
            db.add_all([Consorcio(id=i,nombre=f"Consorcio {i}",direccion="Privada") for i in (1,2,3)])
            db.add_all([Unidad(id=i,consorcio_id=i if i<3 else 1,identificador=f"Unidad {i}") for i in (1,2,3)])
            db.add_all([UsuarioComercio(usuario_id=1,comercio_id=1,rol="PROPIETARIO"),
                        UsuarioComercio(usuario_id=1,comercio_id=2,rol="EMPLEADO")])
            db.add_all([UsuarioConsorcio(usuario_id=1,consorcio_id=1,rol="MIEMBRO",unidad_id=1),
                        UsuarioConsorcio(usuario_id=1,consorcio_id=2,rol="ADMINISTRADOR"),
                        UsuarioConsorcio(usuario_id=1,consorcio_id=3,rol="MIEMBRO"),
                        UsuarioConsorcio(usuario_id=2,consorcio_id=1,rol="ADMINISTRADOR",unidad_id=3)])
            db.add(Plan(id=1,codigo="PRUEBA",nombre="Prueba",precio_mensual=100,limite_unidades=10))
            db.add_all([Suscripcion(consorcio_id=i,plan_id=1,precio_contratado=100,estado="ACTIVA",
                                    fecha_inicio=ahora-timedelta(days=20),fecha_vencimiento=ahora+timedelta(days=1 if i<3 else -1)) for i in (1,2,3)])
            db.add_all([Pedido(id=1,usuario_id=1,comercio_id=2,estado="PENDIENTE",total=100),
                        Pedido(id=2,usuario_id=2,comercio_id=1,estado="PREPARANDO",total=100),
                        Pedido(id=3,usuario_id=3,comercio_id=2,estado="PREPARANDO",total=100),
                        Pedido(id=4,usuario_id=2,comercio_id=2,estado="PREPARANDO",total=100),
                        Pedido(id=5,usuario_id=2,comercio_id=2,estado="PREPARANDO",total=100)])
            db.add_all([Entrega(id=1,pedido_id=2,zona_id=1,destino="Secreto",fecha_publicacion=ahora),
                        Entrega(id=2,pedido_id=3,zona_id=1,destino="Secreto",fecha_publicacion=ahora),
                        Entrega(id=3,pedido_id=4,zona_id=2,destino="Secreto",fecha_publicacion=ahora),
                        Entrega(id=4,pedido_id=5,zona_id=1,destino="Secreto",fecha_publicacion=ahora-timedelta(minutes=11))])
            db.add(Repartidor(usuario_id=1,zona_id=1,transporte="BICICLETA",disponibilidad="DISPONIBLE"))
            db.add_all([Comunicado(id=i,consorcio_id=i if i<4 else 1,autor_id=2,titulo="Secreto",mensaje="Secreto") for i in (1,2,3,4)])
            db.add(LecturaComunicado(comunicado_id=4,usuario_id=1))
            db.add_all([SolicitudConsorcio(id=i,consorcio_id=c,usuario_id=u,titulo="Secreto",descripcion="Secreto",categoria="GENERAL") for i,c,u in ((1,1,1),(2,1,2),(3,2,2),(4,3,1))])
            db.add_all([Expensa(id=i,unidad_id=i,monto=100,estado="PENDIENTE") for i in (1,2,3)])
            db.add(VentaPresencial(id=1,comercio_id=1,registrado_por=1,operacion_id="ficticio",fecha=ahora.date(),creado_en=ahora,medio_pago="EFECTIVO",total=100))
            db.commit()
            def obtener():
                return {i["clave"]:i for i in listar_actividad(db,1,ahora)["items"]}
            r=obtener()
            assert set(r)=={"pedido:1","venta:2","presencial:1","comunicado:1","comunicado:2",
                            "solicitud:1","solicitud:3","expensa:1","cobranza:2","oportunidad:2"}
            assert not r["solicitud:1"]["accion"] and r["solicitud:3"]["accion"]
            assert "Secreto" not in str(r)
            assert r["venta:2"]["accion"]
            db.get(Pedido,2).estado="LISTO";db.commit()
            assert obtener()["venta:2"]["version"]!=r["venta:2"]["version"]
            db.get(Repartidor,1).disponibilidad="NO_DISPONIBLE";db.commit()
            assert "oportunidad:2" not in obtener()
            app=FastAPI();app.include_router(router)
            app.dependency_overrides[get_db]=lambda:db
            app.dependency_overrides[get_current_user]=lambda:db.get(Usuario,1)
            with TestClient(app) as client:
                response=client.get("/actividad")
                assert response.status_code==200
                assert response.headers["Cache-Control"]=="private, no-store"
                assert response.json()["usuario_id"]==1
                import json
                item=next(i for i in response.json()["items"] if i["clave"]=="pedido:1")
                key=json.dumps([item["clave"],item["version"]],separators=(",",":"))
                assert client.post("/actividad/vistas",json={"claves":[key,"inventada"]}).status_code==204
                assert client.get("/actividad").json()["vistos"]==[key]
                assert client.post("/actividad/vistas",json={"claves":[key]}).status_code==204
                assert db.query(ActividadVista).count()==1
                db.add_all([Notificacion(usuario_id=u,area="consorcio",alcance=a,recurso_id=r,
                    titulo="Aviso",detalle="Movimiento",ruta="/consorcios") for u,a,r in
                    [(1,"consorcio",1),(1,"consorcio",3),(2,"consorcio",1),(1,"unidad",3),(1,"consorcio_admin",2)]])
                db.commit()
                history=client.get("/actividad/historial").json()
                assert [i["id"] for i in history["items"]]==[5,1]
                assert history["sin_leer"]==2
                assert client.post("/actividad/historial/leer",json={"ids":[1,3]}).status_code==204
                assert db.get(Notificacion,3).leida_en is None
                assert client.get("/actividad/historial").json()["sin_leer"]==1
                db.query(UsuarioConsorcio).filter_by(usuario_id=1,consorcio_id=2).delete()
                db.commit()
                assert [i["id"] for i in client.get("/actividad/historial").json()["items"]]==[1]
    finally:
        engine.dispose()
