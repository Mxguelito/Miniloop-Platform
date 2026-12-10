import hashlib
import hmac
import re

from core.config import obtener_configuracion


class MercadoPagoWebhook:

    def __init__(self):
        configuracion = obtener_configuracion()
        self.secret = configuracion.mercado_pago_webhook_secret

    def validar_firma(
        self,
        x_signature: str | None,
        x_request_id: str | None,
        data_id: str | None,
    ) -> bool:

        if not self.secret:
            return False

        if not x_signature or not x_request_id or not data_id:
            return False

        partes = {}

        for parte in x_signature.split(","):
            clave, separador, valor = parte.partition("=")

            if not separador:
                return False

            clave = clave.strip()
            valor = valor.strip()

            if clave in partes:
                return False

            partes[clave] = valor

        timestamp = partes.get("ts")
        firma = partes.get("v1")

        if not timestamp or not firma:
            return False

        if not re.fullmatch(r"[0-9]+", timestamp):
            return False

        if not re.fullmatch(r"[a-fA-F0-9]{64}", firma):
            return False

        manifest = (
            f"id:{data_id.lower()};"
            f"request-id:{x_request_id};"
            f"ts:{timestamp};"
        )

        firma_calculada = hmac.new(
            self.secret.encode("utf-8"),
            manifest.encode("utf-8"),
            hashlib.sha256,
        ).hexdigest()

        return hmac.compare_digest(
            firma_calculada,
            firma.lower(),
        )