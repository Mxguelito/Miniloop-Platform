
import os
from pathlib import Path
from threading import Lock

from dotenv import load_dotenv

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

                    # Database
                    instancia.database_url = os.environ["DATABASE_URL"]

                    # Security
                    instancia.secret_key = os.environ["SECRET_KEY"]
                    instancia.algorithm = "HS256"
                    instancia.access_token_expire_minutes = 60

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
