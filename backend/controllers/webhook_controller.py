from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy.orm import Session

from database import get_db
from integrations.mercado_pago_client import MercadoPagoError
from integrations.mercado_pago_webhook import MercadoPagoWebhook
from services.cobro_suscripcion_service import CobroSuscripcionService


router = APIRouter(
    prefix="/webhooks",
    tags=["Webhooks"],
)


# =========================
# WEBHOOK MERCADO PAGO
# =========================

@router.post("/mercado-pago")
def recibir_webhook_mercado_pago(
    request: Request,
    db: Session = Depends(get_db),
):

    x_signature = request.headers.get("x-signature")
    x_request_id = request.headers.get("x-request-id")

    data_id = request.query_params.get("data.id")
    tipo = request.query_params.get("type")

    webhook = MercadoPagoWebhook()

    # Validar autenticidad de la notificación.
    if not webhook.validar_firma(
        x_signature=x_signature,
        x_request_id=x_request_id,
        data_id=data_id,
    ):
        raise HTTPException(
            status_code=401,
            detail="Firma de Mercado Pago inválida.",
        )

    # Procesar únicamente cobros de suscripciones.
    if tipo != "subscription_authorized_payment":
        return {
            "status": "ignored",
        }

    servicio = CobroSuscripcionService(db)

    try:
        cobro = servicio.procesar(data_id)

    except MercadoPagoError:
        raise HTTPException(
            status_code=502,
            detail="No se pudo procesar el cobro.",
        ) from None

    if cobro is None:
        return {
            "status": "ignored",
        }

    return {
        "status": "processed",
    }