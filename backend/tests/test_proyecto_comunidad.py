from datetime import date
from decimal import Decimal

from fastapi import FastAPI, HTTPException
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import Session
from sqlalchemy.pool import StaticPool

from main import app as _app
from database import Base, get_db
from dependencies.auth_dependency import get_current_user
from controllers.proyecto_comunidad_controller import router
from models.usuario import Usuario
from models.consorcio import Consorcio
from models.usuario_consorcio import UsuarioConsorcio
from models.gasto import Gasto
from models.auditoria_admin import AuditoriaAdmin
from services.suscripcion_service import SuscripcionService


def test_proyectos_comunitarios_permisos_etapas_gastos_auditoria(monkeypatch):
    engine = create_engine("sqlite://", poolclass=StaticPool, connect_args={"check_same_thread": False})
    monkeypatch.setattr(SuscripcionService, "validar_acceso", lambda self, cid: None)
    try:
        Base.metadata.create_all(engine)
        with Session(engine) as db:
            db.add_all([Usuario(id=i, nombre=f"Cuenta {i}", email=f"u{i}@example.test", password_hash="ficticio") for i in range(1, 4)])
            db.add_all([Consorcio(id=i, nombre=f"Comunidad {i}", direccion="Ficticia") for i in (1, 2)])
            db.flush()
            db.add_all([UsuarioConsorcio(usuario_id=1, consorcio_id=1, rol="ADMINISTRADOR"),
                        UsuarioConsorcio(usuario_id=2, consorcio_id=1, rol="MIEMBRO"),
                        UsuarioConsorcio(usuario_id=1, consorcio_id=2, rol="ADMINISTRADOR")])
            db.add_all([Gasto(id=i, consorcio_id=cid, concepto=concepto, monto=Decimal(monto), fecha=date(2026,12,1))
                        for i,cid,concepto,monto in [(1,1,"Pintura","250"),(2,1,"Material","800"),(3,2,"Otro","100")]])
            db.commit()
            actor = [1]
            app = FastAPI()
            app.include_router(router)
            app.dependency_overrides[get_db] = lambda: db
            app.dependency_overrides[get_current_user] = lambda: db.get(Usuario, actor[0])
            base = "/consorcios/1/proyectos"
            data = {"titulo":"Pintura", "descripcion":"Entrada común", "presupuesto":"1000"}
            with TestClient(app) as c:
                assert c.post(base,json={**data,"titulo":" "}).status_code == 422
                assert c.post(base,json={**data,"presupuesto":"0"}).status_code == 422
                assert c.post(base,json={**data,"etapa":4}).status_code == 422
                r=c.post(base,json=data)
                assert r.status_code == 201, r.text
                assert r.headers["cache-control"]=="private, no-store"
                p = r.json(); pid=p["id"]; path=f"{base}/{pid}"
                assert p["etapa"]==0 and Decimal(p["gastos_registrados"])==0
                other=c.post(base,json={**data,"titulo":"Otro"}).json()["id"]
                assert c.get(base+"?limite=1").json()["siguiente"]==other
                assert c.get(base+f"?limite=1&antes_de={other}").json()["items"][0]["id"]==pid
                assert c.get(f"/consorcios/2/proyectos/{pid}").status_code==404
                actor[0]=2
                assert c.get(base).json()["es_administrador"] is False
                assert c.get(path).status_code==200
                assert c.post(base,json=data).status_code==403
                assert c.patch(path+"/etapa",json={"accion":"AVANZAR","version":1,"nota":"Plan"}).status_code==403
                assert c.get(path+"/gastos-disponibles").status_code==403
                assert c.post(path+"/gastos/vincular",json={"gasto_id":1,"nota":"Motivo"}).status_code==403
                assert c.get(path+"/historial").json()["items"][0]["actor_id"] is None
                actor[0]=3
                assert c.get(path).status_code==403
                actor[0]=1
                def cambiar(accion, version):
                    return c.patch(path+"/etapa",json={"accion":accion,"version":version,"nota":"Verificado"})
                for etapa in range(1,5):
                    r=cambiar("AVANZAR",p["version"]); assert r.status_code==200,r.text
                    p=r.json(); assert p["etapa"]==etapa
                assert cambiar("AVANZAR",p["version"]).status_code==409
                assert cambiar("RETROCEDER",1).status_code==409
                p=cambiar("RETROCEDER",p["version"]).json()
                p=cambiar("CANCELAR",p["version"]).json(); assert p["cancelado"]
                assert cambiar("AVANZAR",p["version"]).status_code==409
                p=cambiar("REABRIR",p["version"]).json(); assert not p["cancelado"]
                assert [x["id"] for x in c.get(path+"/gastos-disponibles?buscar=%231").json()["items"]]==[1]
                assert c.post(path+"/gastos/vincular",json={"gasto_id":3,"nota":"No"}).status_code==404
                for gid in (1,2):
                    r=c.post(path+"/gastos/vincular",json={"gasto_id":gid,"nota":"Corresponde"});assert r.status_code==200,r.text
                assert Decimal(r.json()["gastos_registrados"])==1050
                assert r.json()["cantidad_gastos"]==2
                assert c.post(f"{base}/{other}/gastos/vincular",json={"gasto_id":1,"nota":"Duplicado"}).status_code==409
                assert c.get(path+"/gastos-disponibles").json()["items"]==[]
                assert len(c.get(path+"/gastos?limite=1").json()["items"])==1
                assert c.post(f"{base}/{other}/gastos/desvincular",json={"gasto_id":1,"nota":"No"}).status_code==404
                r=c.post(path+"/gastos/desvincular",json={"gasto_id":1,"nota":"Corrección"})
                assert Decimal(r.json()["gastos_registrados"])==800
                assert db.query(Gasto).count()==3 and db.get(Gasto,1).monto==250
                eventos=c.get(path+"/historial?limite=2").json()
                assert eventos["siguiente"] and eventos["items"][0]["accion"]=="DESVINCULADO"
                assert eventos["items"][0]["actor_nombre_actual"]=="Cuenta 1"
                actor[0]=2
                assert c.get(path+"/historial").json()["items"][0]["actor_nombre_actual"] is None
                assert db.query(AuditoriaAdmin).filter_by(accion="PROYECTO_GASTO_VINCULADO").count()==2
                def bloqueado(self,cid): raise HTTPException(402,"Suscripción")
                monkeypatch.setattr(SuscripcionService,"validar_acceso",bloqueado)
                assert c.get(path).status_code==402
    finally:
        engine.dispose()
