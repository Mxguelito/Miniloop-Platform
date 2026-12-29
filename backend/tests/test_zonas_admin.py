import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import Session
from sqlalchemy.pool import StaticPool

from controllers.zona_controller import router as zonas_router
from controllers.comercio_controller import router as comercios_router
from database import Base, get_db
from dependencies.auth_dependency import get_current_user
from main import app as _app  # registers application models
from models.comercio import Comercio
from models.usuario import Usuario
from models.usuario_comercio import UsuarioComercio
from models.zona import Zona
from models.auditoria_admin import AuditoriaAdmin


def test_zona_manual_arranque_roles_y_registro_comercial():
    engine=create_engine("sqlite://",poolclass=StaticPool,connect_args={"check_same_thread":False})
    try:
        Base.metadata.create_all(engine,tables=[m.__table__ for m in (Zona,Usuario,Comercio,UsuarioComercio,AuditoriaAdmin)])
        with Session(engine) as db:
            admin=Usuario(nombre="Admin",email="admin@example.test",password_hash="ficticio",rol_global="SUPER_ADMIN")
            normal=Usuario(nombre="Comerciante",email="comercio@example.test",password_hash="ficticio")
            db.add_all([admin,normal]);db.commit()
            usuario=normal
            app=FastAPI()
            app.include_router(zonas_router);app.include_router(comercios_router)
            app.dependency_overrides[get_db]=lambda:db
            app.dependency_overrides[get_current_user]=lambda:usuario
            with TestClient(app) as client:
                assert client.get("/zonas").json()==[]
                assert client.get("/zonas/admin").status_code==403
                assert client.post("/zonas/admin",json={"nombre":"Barrio Centro"}).status_code==403
                usuario=admin
                assert client.get("/zonas/admin").json()==[]
                assert client.post("/zonas/admin",json={"nombre":"  "}).status_code==422
                assert client.post("/zonas/admin",json={"nombre":"x"*101}).status_code==422
                r=client.post("/zonas/admin",json={"nombre":"  Barrio   Centro  "})
                assert r.status_code==201
                zona=r.json()
                assert zona["nombre"]=="Barrio Centro" and zona["estado"]=="ACTIVA"
                assert client.post("/zonas/admin",json={"nombre":"BARRIO CENTRO"}).status_code==409
                assert client.get("/zonas").json()==[zona]
                assert client.get("/zonas/admin").headers["Cache-Control"]=="private, no-store"
                usuario=normal
                r=client.post("/comercios",json={"nombre":"Almacén de prueba","categoria":"Almacén","direccion":"Ficticia","zona_id":zona["id"]})
                assert r.status_code==201
                assert r.json()["zona_id"]==zona["id"]
                assert client.get("/comercios").json()[0]["id"]==r.json()["id"]
    finally:
        engine.dispose()


def test_creacion_concurrente_zonas_postgresql():
    import os
    from concurrent.futures import ThreadPoolExecutor
    from threading import Barrier
    from uuid import uuid4
    from fastapi import HTTPException
    from sqlalchemy import text
    from sqlalchemy.engine import make_url
    from schemas.zona import ZonaCreate
    from services.zona_service import ZonaService

    url=os.getenv("TEST_DATABASE_URL")
    if not url:
        pytest.skip("PostgreSQL de integración no configurado")
    parsed=make_url(url)
    if parsed.get_backend_name()!="postgresql" or parsed.database!="miniloop_test":
        pytest.fail("Se requiere PostgreSQL miniloop_test")
    schema="zonas_"+uuid4().hex
    admin_engine=create_engine(url)
    isolated=None
    try:
        with admin_engine.begin() as conn:
            conn.execute(text(f'CREATE SCHEMA "{schema}"'))
        isolated=create_engine(url,connect_args={"options":f"-csearch_path={schema}"})
        Zona.__table__.create(isolated)
        AuditoriaAdmin.__table__.create(isolated)
        Usuario.__table__.create(isolated)
        with Session(isolated) as db:
            db.add(Usuario(id=1,nombre="Admin",email="admin@example.test",password_hash="ficticio",rol_global="SUPER_ADMIN"))
            db.commit()
        barrier=Barrier(2)
        def crear(nombre):
            with Session(isolated) as db:
                barrier.wait(timeout=10)
                try:
                    ZonaService(db).crear(ZonaCreate(nombre=nombre), 1)
                    return 201
                except HTTPException as e:
                    return e.status_code
        with ThreadPoolExecutor(max_workers=2) as pool:
            assert sorted(pool.map(crear,["Barrio Centro","BARRIO CENTRO"]))==[201,409]
        with Session(isolated) as db:
            assert len(db.query(Zona).all())==1
            evento=db.query(AuditoriaAdmin).one()
            assert evento.accion=="ZONA_CREAR" and evento.actor_id==1
            assert evento.actor_rol_global_evento=="SUPER_ADMIN"
    finally:
        if isolated is not None:
            isolated.dispose()
        try:
            with admin_engine.begin() as conn:
                conn.execute(text(f'DROP SCHEMA IF EXISTS "{schema}" CASCADE'))
        finally:
            admin_engine.dispose()
