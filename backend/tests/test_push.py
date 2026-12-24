from base64 import urlsafe_b64encode
from datetime import timedelta
import pytest
from fastapi import HTTPException
from sqlalchemy import create_engine, select, text
from sqlalchemy.orm import Session
from main import app as _app
from database import Base
from models.usuario import Usuario
from models.notificacion import Notificacion as N
from models.push import PushSuscripcion as S, PushEnvio as E
from services import push_service as ps

KEY = urlsafe_b64encode(b"\x04"+b"a"*64).decode().rstrip("=")
AUTH = urlsafe_b64encode(b"a"*16).decode().rstrip("=")
ENDPOINT = "https://fcm.googleapis.com/fcm/send/prueba"


@pytest.fixture
def db(monkeypatch):
    monkeypatch.setenv("MINILOOP_PUSH_ENABLED", "1")
    monkeypatch.setenv("MINILOOP_VAPID_PUBLIC_KEY", KEY)
    engine = create_engine("sqlite://")
    with engine.begin() as con:
        con.execute(text("PRAGMA foreign_keys=ON"))
    # A subset is enough for current visibility checks. SQLite fixtures do not run triggers.
    from models.usuario_comercio import UsuarioComercio
    from models.usuario_consorcio import UsuarioConsorcio
    from models.suscripcion import Suscripcion
    from models.repartidor import Repartidor
    from models.unidad import Unidad
    # SQLite accepts references to tables not yet created, but FK checks on insert need all dependencies.
    Base.metadata.create_all(engine)
    with Session(engine) as session:
        session.add_all([Usuario(id=i,nombre="Prueba",email=f"test{i}@example.test",password_hash="x") for i in [1,2]])
        session.commit()
        yield session
    engine.dispose()


@pytest.mark.parametrize("endpoint", [
    "http://fcm.googleapis.com/x","https://127.0.0.1/x","https://fcm.googleapis.com.evil.test/x",
    "https://fcm.googleapis.com:444/x","https://x@fcm.googleapis.com/x","https://fcm.googleapis.com/",
    "https://fcm.googleapis.com/x#secret","https://fcm.googleapis.com/x\n"])
def test_reject_arbitrary_endpoints(endpoint):
    assert not ps.endpoint_valido(endpoint)


def test_opt_in_ownership_and_expiration(db, monkeypatch):
    assert ps.configuracion()["habilitado"]
    ps.suscribir(db,1,ENDPOINT,KEY,AUTH)
    assert ps.estado(db,1,ENDPOINT)
    assert not ps.estado(db,2,ENDPOINT)
    with pytest.raises(HTTPException) as error:
        ps.suscribir(db,2,ENDPOINT,KEY,AUTH)
    assert error.value.status_code == 409
    db.rollback()
    ps.desuscribir(db,2,ENDPOINT)
    assert ps.estado(db,1,ENDPOINT)
    ps.desuscribir(db,1,ENDPOINT)
    assert not ps.estado(db,1,ENDPOINT)
    monkeypatch.delenv("MINILOOP_PUSH_ENABLED")
    assert ps.configuracion() == {"habilitado":False,"clave_publica":None}
    with pytest.raises(HTTPException):
        ps.suscribir(db,1,ENDPOINT,KEY,AUTH)


def queue(db, leida=False, alcance="usuario", recurso=1):
    if not ps.estado(db,1,ENDPOINT):
        ps.suscribir(db,1,ENDPOINT,KEY,AUTH)
    sub=db.scalar(select(S))
    n=N(usuario_id=1,area="pedidos",alcance=alcance,recurso_id=recurso,
        titulo="Prueba",detalle="Privado",ruta="/mis-pedidos",leida_en=ps.ahora() if leida else None)
    db.add(n);db.flush()
    job=E(notificacion_id=n.id,suscripcion_id=sub.id)
    db.add(job);db.commit()
    return job


def test_retry_success_read_and_revoked(db):
    job=queue(db)
    called=[]
    assert ps.procesar_uno(db, lambda s: called.append(s.id) or 503)
    assert job.intentos == 1
    assert not ps.procesar_uno(db,lambda _: pytest.fail("Premature retry"))
    job.proximo_intento=ps.ahora()-timedelta(seconds=1);db.commit()
    assert ps.procesar_uno(db,lambda _: 201)
    assert not db.scalar(select(E))
    queue(db,leida=True)
    assert ps.procesar_uno(db,lambda _: pytest.fail("Read event sent"))
    queue(db,alcance="comercio",recurso=99)
    assert ps.procesar_uno(db,lambda _: pytest.fail("Revoked permission sent"))
    assert not db.scalar(select(E))
    queue(db)
    assert ps.procesar_uno(db,lambda _: 410)
    assert not db.scalar(select(S))


def test_device_limit(db):
    for i in range(5):
        ps.suscribir(db,1,ENDPOINT+str(i),KEY,AUTH)
    with pytest.raises(HTTPException) as err:
        ps.suscribir(db,1,ENDPOINT+"6",KEY,AUTH)
    assert err.value.status_code == 409
    db.rollback()


def test_sender_generic_payload_and_no_redirect(monkeypatch):
    import requests
    import pywebpush
    from types import SimpleNamespace
    from scripts.enviar_notificaciones_push import crear_emisor
    monkeypatch.setenv("MINILOOP_PUSH_ENABLED","1")
    monkeypatch.setenv("MINILOOP_VAPID_PUBLIC_KEY",KEY)
    monkeypatch.setenv("MINILOOP_VAPID_PRIVATE_KEY","fake-private-key")
    monkeypatch.setenv("MINILOOP_VAPID_SUBJECT","mailto:example@example.test")
    def transport(self,method,url,**kwargs):
        assert kwargs["allow_redirects"] is False
        return SimpleNamespace(status_code=201)
    monkeypatch.setattr(requests.Session,"request",transport)
    def fake_webpush(**kwargs):
        assert kwargs["data"]=='{"type":"activity"}'
        assert kwargs["timeout"]==5 and kwargs["ttl"]==300
        return kwargs["requests_session"].request("POST",ENDPOINT,allow_redirects=True)
    monkeypatch.setattr(pywebpush,"webpush",fake_webpush)
    assert crear_emisor()(SimpleNamespace(endpoint=ENDPOINT,p256dh=KEY,auth=AUTH))==201
