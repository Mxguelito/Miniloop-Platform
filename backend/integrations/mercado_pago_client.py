
import json
import logging
from urllib.error import HTTPError, URLError
from urllib.parse import urlsplit
from urllib.request import Request, urlopen

from core.config import obtener_configuracion

logger = logging.getLogger(__name__)


class MercadoPagoError(Exception):
    pass


class MercadoPagoClient:

    BASE_URL = "https://api.mercadopago.com"
    TIMEOUT = 15

    def __init__(self):
        configuracion = obtener_configuracion()
        self.access_token = configuracion.mercado_pago_access_token

        if not self.access_token:
            raise MercadoPagoError(
                "Mercado Pago no está configurado"
            )

    def _solicitud(
        self,
        metodo: str,
        endpoint: str,
        datos: dict | None = None,
    ) -> dict:

        contenido = (
            json.dumps(datos).encode("utf-8")
            if datos is not None
            else None
        )

        url = f"{self.BASE_URL}{endpoint}"
        url_validada = urlsplit(url)

        if (
        url_validada.scheme != "https"
           or url_validada.netloc != "api.mercadopago.com"
               ):
         raise MercadoPagoError(
        "URL de Mercado Pago no permitida"
            )

        solicitud = Request(
            url=url,
            data=contenido,
            headers={
                "Authorization": f"Bearer {self.access_token}",
                "Content-Type": "application/json",
                "Accept": "application/json",
            },
            method=metodo,
        )

        try:
            with urlopen(
                solicitud,
                timeout=self.TIMEOUT,
            ) as respuesta:
                return json.load(respuesta)

        except HTTPError as error:
            logger.error(
                "Mercado Pago: metodo=%s recurso=%s HTTP=%s",
                metodo,
                endpoint.split("/")[1],
                error.code,
            )

            raise MercadoPagoError(
                f"Mercado Pago respondió con HTTP {error.code}"
            ) from None

        except (URLError, TimeoutError):
            raise MercadoPagoError(
                "No se pudo establecer comunicación con Mercado Pago"
            ) from None

        except (ValueError, UnicodeError):
            raise MercadoPagoError(
                "Mercado Pago devolvió una respuesta inválida"
            ) from None

    def obtener_usuario(self) -> dict:
        return self._solicitud(
            metodo="GET",
            endpoint="/users/me",
        )


    def crear_suscripcion(
        self,
        motivo: str,
        referencia_externa: str,
        email_pagador: str,
        monto: float,
        url_retorno: str,
    ) -> dict:

        datos = {
            "reason": motivo,
            "external_reference": referencia_externa,
            "payer_email": email_pagador,
            "auto_recurring": {
                "frequency": 1,
                "frequency_type": "months",
                "transaction_amount": monto,
                "currency_id": "ARS",
            },
            "back_url": url_retorno,
            "status": "pending",
        }

        return self._solicitud(
            metodo="POST",
            endpoint="/preapproval",
            datos=datos,
        )

    def obtener_suscripcion(
        self,
        suscripcion_id: str,
    ) -> dict:

        return self._solicitud(
            metodo="GET",
            endpoint=f"/preapproval/{suscripcion_id}",
        )


    def obtener_cobro_suscripcion(
        self,
        cobro_id: str,
    ) -> dict:

        return self._solicitud(
            metodo="GET",
            endpoint=f"/authorized_payments/{cobro_id}",
        )


    def obtener_pago(
        self,
        pago_id: str,
    ) -> dict:

        if not pago_id.isascii() or not pago_id.isdecimal():
            raise MercadoPagoError(
                "Identificador de pago inválido."
            )

        return self._solicitud(
            metodo="GET",
            endpoint=f"/v1/payments/{pago_id}",
        )


    def cancelar_suscripcion(
        self,
        suscripcion_id: str,
    ) -> dict:

        return self._solicitud(
            metodo="PUT",
            endpoint=f"/preapproval/{suscripcion_id}",
            datos={
                "status": "cancelled",
            },
        )


