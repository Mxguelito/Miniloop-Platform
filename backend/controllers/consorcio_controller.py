from fastapi import APIRouter, Depends, HTTPException, status
from urllib.parse import urlencode

from integrations.mercado_pago_client import MercadoPagoClient, MercadoPagoError
from sqlalchemy.orm import Session

from database import get_db
from dependencies.auth_dependency import get_current_user
from models.usuario import Usuario
from schemas.consorcio import (
    ConsorcioCreate,
    ConsorcioResponse,
    MiembroConsorcioResponse,
)
from schemas.suscripcion import (
    SuscripcionResponse,
    CobroSuscripcionResponse,
)
from services.consorcio_service import ConsorcioService
from services.cobro_suscripcion_service import CobroSuscripcionService
from services.suscripcion_service import SuscripcionService


router = APIRouter(
    prefix="/consorcios",
    tags=["Consorcios"]
)


@router.post(
    "",
    response_model=ConsorcioResponse,
    status_code=status.HTTP_201_CREATED
)
def crear_consorcio(
    data: ConsorcioCreate,
    db: Session = Depends(get_db),
    usuario: Usuario = Depends(get_current_user)
):
    service = ConsorcioService(db)

    return service.crear(
        data,
        usuario
    )


@router.get(
    "/mios",
    response_model=list[ConsorcioResponse]
)
def listar_mis_consorcios(
    db: Session = Depends(get_db),
    usuario: Usuario = Depends(get_current_user)
):
    service = ConsorcioService(db)

    return service.listar_del_usuario(
        usuario
    )

# =========================
# LISTAR MIEMBROS
# =========================

@router.get(
    "/{consorcio_id}/miembros",
    response_model=list[MiembroConsorcioResponse]
)
def listar_miembros(
    consorcio_id: int,
    db: Session = Depends(get_db),
    usuario: Usuario = Depends(get_current_user)
):
    service = ConsorcioService(db)

    return service.listar_miembros(
        consorcio_id,
        usuario
    )

# =========================
# ASIGNAR UNIDAD A MIEMBRO
# =========================

@router.patch(
    "/{consorcio_id}/miembros/{usuario_id}/unidad"
)
def asignar_unidad(
    consorcio_id: int,
    usuario_id: int,
    unidad_id: int,
    db: Session = Depends(get_db),
    usuario: Usuario = Depends(get_current_user)
):
    service = ConsorcioService(db)

    return service.asignar_unidad(
        consorcio_id=consorcio_id,
        usuario_id=usuario_id,
        unidad_id=unidad_id,
        usuario=usuario
    )


@router.get(
    "/{consorcio_id}",
    response_model=ConsorcioResponse
)
def obtener_consorcio(
    consorcio_id: int,
    db: Session = Depends(get_db),
    usuario: Usuario = Depends(get_current_user)
):
    service = ConsorcioService(db)

    return service.obtener_del_usuario(
        consorcio_id,
        usuario
    )

# =========================
# INICIAR CHECKOUT
# =========================

@router.post(
    "/{consorcio_id}/suscripcion/checkout",
    status_code=status.HTTP_200_OK,
)
def iniciar_checkout(
    consorcio_id: int,
    db: Session = Depends(get_db),
    usuario: Usuario = Depends(get_current_user),
):
    service = SuscripcionService(db)

    return service.iniciar_checkout(
        consorcio_id=consorcio_id,
        usuario=usuario,
    )


# =========================
# CONSULTAR SUSCRIPCION
# =========================

@router.get(
    "/{consorcio_id}/suscripcion",
    response_model=SuscripcionResponse,
)
def consultar_suscripcion(
    consorcio_id: int,
    db: Session = Depends(get_db),
    usuario: Usuario = Depends(get_current_user),
):
    service = SuscripcionService(db)

    return service.consultar(
        consorcio_id=consorcio_id,
        usuario=usuario,
    )


# =========================
# LISTAR HISTORIAL DE COBROS
# =========================

@router.get(
    "/{consorcio_id}/suscripcion/cobros",
    response_model=list[CobroSuscripcionResponse],
)
def listar_cobros_suscripcion(
    consorcio_id: int,
    db: Session = Depends(get_db),
    usuario: Usuario = Depends(get_current_user),
):
    service = SuscripcionService(db)

    return service.listar_cobros(
        consorcio_id=consorcio_id,
        usuario=usuario,
    )

# =========================
# CANCELAR RENOVACION AUTOMATICA
# =========================

@router.post(
    "/{consorcio_id}/suscripcion/cancelar-renovacion",
    status_code=status.HTTP_200_OK,
)
def cancelar_renovacion(
    consorcio_id: int,
    db: Session = Depends(get_db),
    usuario: Usuario = Depends(get_current_user),
):
    service = SuscripcionService(db)

    return service.cancelar_renovacion(
        consorcio_id=consorcio_id,
        usuario=usuario,
    )


@router.get("/{consorcio_id}/suscripcion/diagnostico-cobros")
def diagnosticar_cobros(
    consorcio_id: int,
    db: Session = Depends(get_db),
    usuario: Usuario = Depends(get_current_user),
):
    service = SuscripcionService(db)
    if not service.consorcio_repository.es_administrador(
        consorcio_id, usuario.id
    ):
        raise HTTPException(status_code=403, detail="Sin permisos.")

    suscripcion = service.repository.obtener_ultima(consorcio_id)
    if suscripcion is None or not suscripcion.mercado_pago_id:
        raise HTTPException(status_code=404, detail="Sin suscripción vinculada.")

    try:
        cliente = MercadoPagoClient()
        respuesta = cliente._solicitud(
            metodo="GET",
            endpoint="/authorized_payments/search?" + urlencode({
                "preapproval_id": suscripcion.mercado_pago_id,
                "limit": 12,
                "offset": 0,
            }),
        )
        resultados = respuesta.get("results")
        if not isinstance(resultados, list):
            raise MercadoPagoError("Respuesta de búsqueda inválida.")
        return {
            "cobros": [
                {
                    "id": item.get("id"),
                    "estado": item.get("status"),
                    "estado_pago": (item.get("payment") or {}).get("status"),
                }
                for item in resultados
                if isinstance(item, dict)
                and item.get("preapproval_id") == suscripcion.mercado_pago_id
            ],
        }
    except MercadoPagoError:
        raise HTTPException(
            status_code=502,
            detail="No se pudieron consultar los cobros en Mercado Pago.",
        ) from None


@router.post("/{consorcio_id}/suscripcion/verificar-pago")
def verificar_pago(
    consorcio_id: int,
    db: Session = Depends(get_db),
    usuario: Usuario = Depends(get_current_user),
):
    service = SuscripcionService(db)
    if not service.consorcio_repository.es_administrador(consorcio_id, usuario.id):
        raise HTTPException(status_code=403, detail="Sin permisos.")
    suscripcion = service.repository.obtener_ultima(consorcio_id)
    if suscripcion is None or not suscripcion.mercado_pago_id:
        raise HTTPException(status_code=409, detail="Primero iniciá la contratación.")
    if suscripcion.estado != "PENDIENTE":
        return {"verificado": False}
    externo = suscripcion.mercado_pago_id
    try:
        respuesta = MercadoPagoClient()._solicitud(
            metodo="GET",
            endpoint="/authorized_payments/search?" + urlencode({
                "preapproval_id": externo, "limit": 12, "offset": 0,
            }),
        )
        resultados = respuesta.get("results") if isinstance(respuesta, dict) else None
        if not isinstance(resultados, list):
            raise MercadoPagoError("Respuesta de búsqueda inválida.")
        for item in resultados:
            if not isinstance(item, dict) or item.get("preapproval_id") != externo:
                continue
            pago = item.get("payment")
            if not isinstance(pago, dict) or pago.get("status") != "approved":
                continue
            cobro = CobroSuscripcionService(db).procesar(
                str(item.get("id")), suscripcion_esperada=externo,
            )
            if cobro is not None:
                return {"verificado": True}
        return {"verificado": False}
    except MercadoPagoError:
        db.rollback()
        raise HTTPException(status_code=502, detail="No se pudo verificar el pago con Mercado Pago.") from None


@router.post("/{consorcio_id}/suscripcion/simular-pago", response_model=SuscripcionResponse)
def simular_pago(
    consorcio_id: int,
    db: Session = Depends(get_db),
    usuario: Usuario = Depends(get_current_user),
):
    return SuscripcionService(db).simular_pago(consorcio_id, usuario)
