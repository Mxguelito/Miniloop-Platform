
import os
from pathlib import Path
from threading import Lock

from dotenv import load_dotenv
from core.admin_mfa import cargar_secretos

ENV_PATH = Path(__file__).resolve().parent.parent / ".env"
load_dotenv(ENV_PATH)


class Configuracion:
    _instancia = None
    _lock = Lock()

    def __new__(cls):
        if cls._instancia is None:
            with cls._lock:
                if cls._instancia is None:
                    instancia = super().__new__(cls)

                    # Environment
                    instancia.app_env = os.getenv(
                       "APP_ENV", "development"
                         ).strip().lower()

                    if instancia.app_env not in {"development", "production"}:
                     raise ValueError(
        "APP_ENV debe ser development o production"
    )

                    instancia.es_produccion = instancia.app_env == "production"

                    instancia.enable_payment_simulation = (
                        not instancia.es_produccion
                        and os.getenv("ENABLE_PAYMENT_SIMULATION", "false").strip().lower() == "true"
                    )

                    instancia.enable_legal_request_pilot = (
                        not instancia.es_produccion
                        and os.getenv("ENABLE_LEGAL_REQUEST_PILOT", "false").strip().lower() == "true"
                    )

                    instancia.enable_contract_acceptance_pilot = (
                        not instancia.es_produccion
                        and os.getenv("ENABLE_CONTRACT_ACCEPTANCE_PILOT", "false").strip().lower() == "true"
                    )

                    # Database
                    instancia.database_url = os.environ["DATABASE_URL"]

                    # Security
                    instancia.secret_key = os.environ["SECRET_KEY"]
                    instancia.algorithm = "HS256"
                    instancia.access_token_expire_minutes = 60
                    mfa_required = os.getenv("SUPER_ADMIN_MFA_REQUIRED", "false").strip().lower()
                    if mfa_required not in {"true", "false"}:
                        raise ValueError("SUPER_ADMIN_MFA_REQUIRED debe ser true o false")
                    instancia.admin_mfa_required = mfa_required == "true"
                    instancia.admin_mfa_secrets = cargar_secretos(os.getenv("SUPER_ADMIN_MFA_SECRETS", "{}"))
                    if instancia.admin_mfa_required and not instancia.admin_mfa_secrets:
                        raise ValueError("SUPER_ADMIN_MFA_SECRETS requerido cuando MFA está habilitado")

                    if instancia.es_produccion:
                      if (
        len(instancia.secret_key.encode("utf-8")) < 32
        or instancia.secret_key in {
            "REEMPLAZAR_CON_UNA_CLAVE_SEGURA",
            "REEMPLAZAR_CON_UNA_CLAVE_ALEATORIA_SEGURA",
            "clave-temporal-solo-desarrollo-local",
        }
    ):
                       raise ValueError(
            "SECRET_KEY debe ser segura en producción"
        )

                    # CORS
                    instancia.cors_origins = [
                        origen.strip()
                        for origen in os.getenv(
                            "CORS_ORIGINS",
                            "http://localhost:5173,"
                            "http://localhost:4173,"
                            "http://127.0.0.1:5173,"
                            "http://127.0.0.1:4173",
                        ).split(",")
                        if origen.strip()
                    ]

                    # Mercado Pago
                    instancia.mercado_pago_access_token = os.getenv(
                        "MERCADO_PAGO_ACCESS_TOKEN", ""
                    )
                    instancia.mercado_pago_back_url = os.getenv(
                        "MERCADO_PAGO_BACK_URL", ""
                    )
                    instancia.mercado_pago_webhook_secret = os.getenv(
                        "MERCADO_PAGO_WEBHOOK_SECRET", ""
                    )

                    cls._instancia = instancia

        return cls._instancia


def obtener_configuracion() -> Configuracion:
    return Configuracion()
