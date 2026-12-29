"""Critical access gate using real signed tokens and real user state, no payments."""
from datetime import datetime, timedelta, UTC

import jwt
import pytest
from fastapi import FastAPI, HTTPException
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import Session
from sqlalchemy.pool import StaticPool

from main import app as _app
from controllers.control_plataforma_controller import router
from core.security import config, crear_access_token, obtener_identidad_sesion
from database import get_db
from models.usuario import Usuario


@pytest.mark.parametrize("sub,sv", [("0",0),("-1",0),("2147483648",0),("01",0),
    ("1",9223372036854775808),("1",True),("1",-1),("１",0)])
def test_rechazar_identidad_fuera_del_dominio(sub, sv):
    token = jwt.encode({"sub":sub,"sv":sv,"exp":datetime.now(UTC)+timedelta(minutes=5)},
                       config.secret_key, algorithm=config.algorithm)
    with pytest.raises(HTTPException) as exc:
        obtener_identidad_sesion(token)
    assert exc.value.status_code == 401


def test_puertas_admin_con_token_real_y_revocacion(monkeypatch):
    monkeypatch.setattr(config, "admin_mfa_required", False)
    engine = create_engine("sqlite://", poolclass=StaticPool, connect_args={"check_same_thread":False})
    Usuario.__table__.create(engine)
    api = FastAPI()
    api.include_router(router)
    def get_session():
        with Session(engine) as db:
            yield db
    api.dependency_overrides[get_db] = get_session
    try:
        with Session(engine) as db:
            db.add_all([Usuario(id=1,nombre="Admin ficticio",email="admin@example.test",password_hash="ficticio",rol_global="SUPER_ADMIN"),
                        Usuario(id=2,nombre="Vecino ficticio",email="vecino@example.test",password_hash="ficticio")])
            db.commit()
        def bearer(uid):
            return {"Authorization":"Bearer "+crear_access_token(uid)}
        rutas = ["resumen","auditoria","monitoreo-seguridad","monitoreo-rendimiento","registros/consorcios"]
        with TestClient(api) as c:
            for ruta in rutas:
                path = "/admin/plataforma/"+ruta
                assert c.get(path).status_code in (401,403)
                assert c.get(path,headers=bearer(2)).status_code == 403
            assert c.post("/admin/plataforma/auditoria/exportar",json={"ids":[1]},headers=bearer(2)).status_code == 403
            h = bearer(1)
            path = "/admin/plataforma/monitoreo-rendimiento"
            assert c.get(path,headers=h).status_code == 200
            with Session(engine) as db:
                db.get(Usuario,1).session_version = 1
                db.commit()
            for ruta in rutas:
                assert c.get("/admin/plataforma/"+ruta,headers=h).status_code == 401
            assert c.post("/admin/plataforma/auditoria/exportar",json={"ids":[1]},headers=h).status_code == 401
    finally:
        engine.dispose()
