from types import SimpleNamespace
from unittest.mock import Mock

import pytest
from fastapi import HTTPException
from fastapi.security import HTTPAuthorizationCredentials

from core.admin_mfa import codigo_totp
from core.security import crear_access_token, token_admin_verificado
from dependencies.auth_dependency import get_current_user
from schemas.auth_schema import LoginRequest
from services.usuario_service import UsuarioService, password_hash

SEED = b"12345678901234567890"


@pytest.fixture
def setup(monkeypatch):
    policy = SimpleNamespace(admin_mfa_required=True, admin_mfa_secrets={1: SEED})
    monkeypatch.setattr("services.usuario_service.obtener_configuracion", lambda: policy)
    monkeypatch.setattr("dependencies.auth_dependency.obtener_configuracion", lambda: policy)
    monkeypatch.setattr("services.usuario_service.time", lambda: 600)
    user = SimpleNamespace(id=1, session_version=0, email="fake@example.com", estado="ACTIVO",
                           rol_global="SUPER_ADMIN", password_hash=password_hash.hash("test-password"),
                           mfa_last_step=None, mfa_attempt_window=None, mfa_attempt_count=None)
    svc = UsuarioService.__new__(UsuarioService)
    svc.repository = Mock()
    svc.repository.buscar_por_email.return_value = user
    svc.repository.bloquear_para_mfa.return_value = user
    return svc, user, policy


def login(svc, code=None):
    return svc.login(LoginRequest(email="fake@example.com", password="test-password", codigo_mfa=code))


def test_mfa_required_no_token_and_replay(setup):
    svc, user, _ = setup
    with pytest.raises(HTTPException) as exc:
        login(svc)
    assert exc.value.status_code == 403
    code = codigo_totp(SEED, 20)
    token = login(svc, code)["access_token"]
    assert token_admin_verificado(token, user.id, SEED)
    assert user.mfa_last_step == 20
    svc.repository.confirmar_mfa.assert_called_once()
    with pytest.raises(HTTPException) as exc:
        login(svc, code)
    assert exc.value.status_code == 403
    assert svc.repository.confirmar_mfa.call_count == 2


def test_attempt_limit_persists(setup):
    svc, user, _ = setup
    for _ in range(5):
        with pytest.raises(HTTPException) as exc:
            login(svc, "bad")
        assert exc.value.status_code == 403
    assert user.mfa_attempt_count == 5
    with pytest.raises(HTTPException) as exc:
        login(svc, codigo_totp(SEED, 20))
    assert exc.value.status_code == 429


def test_unconfigured_admin_fails_closed(setup):
    svc, _, policy = setup
    policy.admin_mfa_secrets = {}
    with pytest.raises(HTTPException) as exc:
        login(svc, codigo_totp(SEED, 20))
    assert exc.value.status_code == 403


def test_normal_user_not_affected(setup):
    svc, user, _ = setup
    user.rol_global = "USUARIO"
    assert login(svc)["access_token"]
    svc.repository.bloquear_para_mfa.assert_not_called()


def test_old_session_rejected_even_outside_admin_routes(setup):
    _, user, _ = setup
    db = Mock()
    db.query.return_value.filter.return_value.first.return_value = user
    def credentials(token):
        return HTTPAuthorizationCredentials(scheme="Bearer", credentials=token)
    with pytest.raises(HTTPException) as exc:
        get_current_user(credentials(crear_access_token(1)), db)
    assert exc.value.status_code == 401
    assert get_current_user(credentials(crear_access_token(1, admin_mfa_seed=SEED)), db) is user


def test_same_code_concurrent_postgresql(setup):
    import os
    from concurrent.futures import ThreadPoolExecutor
    from threading import Barrier
    from uuid import uuid4
    from sqlalchemy import create_engine, text
    from sqlalchemy.engine import make_url
    from sqlalchemy.orm import Session
    from main import app  # register related models
    from models.usuario import Usuario

    _, user, _ = setup
    url = os.getenv("TEST_DATABASE_URL")
    if not url:
        pytest.skip("PostgreSQL de integración no configurado")
    parsed = make_url(url)
    if parsed.get_backend_name() != "postgresql" or parsed.database != "miniloop_test":
        pytest.fail("Se requiere PostgreSQL miniloop_test")
    schema = "mfa_" + uuid4().hex
    admin_engine = create_engine(url)
    isolated = None
    try:
        with admin_engine.begin() as conn:
            conn.execute(text(f'CREATE SCHEMA "{schema}"'))
        isolated = create_engine(url, connect_args={"options": f"-csearch_path={schema}"})
        Usuario.__table__.create(isolated)
        with Session(isolated) as db:
            db.add(Usuario(id=1, nombre="Ficticio", email="fake@example.com",
                           password_hash=user.password_hash, rol_global="SUPER_ADMIN"))
            db.commit()
        barrier = Barrier(2)
        def attempt(_):
            with Session(isolated) as db:
                barrier.wait(timeout=10)
                try:
                    login(UsuarioService(db), codigo_totp(SEED, 20))
                    return 200
                except HTTPException as exc:
                    return exc.status_code
        with ThreadPoolExecutor(max_workers=2) as pool:
            assert sorted(pool.map(attempt, range(2))) == [200, 403]
        with Session(isolated) as db:
            result = db.get(Usuario, 1)
            assert result.mfa_last_step == 20
            assert result.mfa_attempt_count == 2
    finally:
        if isolated is not None:
            isolated.dispose()
        try:
            with admin_engine.begin() as conn:
                conn.execute(text(f'DROP SCHEMA IF EXISTS "{schema}" CASCADE'))
        finally:
            admin_engine.dispose()
