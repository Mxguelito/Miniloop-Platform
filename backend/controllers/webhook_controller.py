from fastapi import APIRouter, HTTPException, Request

from integrations.mercado_pago_webhook import MercadoPagoWebhook


router = APIRouter(
    prefix="/webhooks",
    tags=["Webhooks"],
)


@router.post("/mercado-pago")
async def recibir_webhook_mercado_pago(
    request: Request,
):
    x_signature = request.headers.get("x-signature")
    x_request_id = request.headers.get("x-request-id")

    data_id = request.query_params.get("data.id")

    webhook = MercadoPagoWebhook()

    if not webhook.validar_firma(
        x_signature=x_signature,
        x_request_id=x_request_id,
        data_id=data_id,
    ):
        raise HTTPException(
            status_code=401,
            detail="Firma de Mercado Pago inválida.",
        )

    # Hasta implementar el procesamiento,
    # no confirmar la recepción como exitosa.
    raise HTTPException(
        status_code=503,
        detail="Procesamiento de notificaciones pendiente.",
    )