import secrets

import pytest

from core.config import Configuracion


@pytest.fixture(autouse=True)
def configurar_entorno(monkeypatch):
    monkeypatch.setattr(Configuracion, "_instancia", None)
    monkeypatch.setenv(
        "DATABASE_URL",
        "postgresql+psycopg://test:test@localhost/test",
    )
    monkeypatch.setenv("APP_ENV", "development")
    monkeypatch.setenv("SECRET_KEY", secrets.token_hex(32))


def test_entorno_desarrollo():
    config = Configuracion()

    assert config.app_env == "development"
    assert config.es_produccion is False


def test_entorno_produccion(monkeypatch):
    monkeypatch.setenv("APP_ENV", "production")

    config = Configuracion()

    assert config.es_produccion is True


def test_entorno_invalido(monkeypatch):
    monkeypatch.setenv("APP_ENV", "invalido")

    with pytest.raises(ValueError, match="APP_ENV"):
        Configuracion()


def test_produccion_clave_corta(monkeypatch):
    monkeypatch.setenv("APP_ENV", "production")
    monkeypatch.setenv("SECRET_KEY", "clave-corta")

    with pytest.raises(ValueError, match="SECRET_KEY"):
        Configuracion()


def test_produccion_clave_de_ejemplo(monkeypatch):
    monkeypatch.setenv("APP_ENV", "production")
    monkeypatch.setenv(
        "SECRET_KEY",
        "REEMPLAZAR_CON_UNA_CLAVE_SEGURA",
    )

    with pytest.raises(ValueError, match="SECRET_KEY"):
        Configuracion()


def test_produccion_clave_segura(monkeypatch):
    monkeypatch.setenv("APP_ENV", "production")
    monkeypatch.setenv("SECRET_KEY", secrets.token_hex(32))

    config = Configuracion()

    assert config.es_produccion is True
    assert len(config.secret_key) == 64

def test_mfa_required_without_enrollment_fails_startup(monkeypatch):
    monkeypatch.setenv("SUPER_ADMIN_MFA_REQUIRED", "true")
    monkeypatch.setenv("SUPER_ADMIN_MFA_SECRETS", "{}")
    with pytest.raises(ValueError, match="SUPER_ADMIN_MFA_SECRETS"):
        Configuracion()


def test_mfa_default_disabled(monkeypatch):
    monkeypatch.delenv("SUPER_ADMIN_MFA_REQUIRED", raising=False)
    monkeypatch.setenv("SUPER_ADMIN_MFA_SECRETS", "{}")
    assert Configuracion().admin_mfa_required is False
