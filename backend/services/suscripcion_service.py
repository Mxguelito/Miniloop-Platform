
from datetime import datetime, timezone
from schemas.suscripcion import (
    SuscripcionResponse,
    CobroSuscripcionResponse,
)
from repositories.cobro_suscripcion_repository import (
    CobroSuscripcionRepository,
)
from uuid import uuid4
from urllib.parse import urlparse

from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from core.config import obtener_configuracion
from integrations.mercado_pago_client import (
    MercadoPagoClient,
    MercadoPagoError,
)
from models.consorcio import Consorcio
from models.plan import Plan
from models.suscripcion import Suscripcion
from models.usuario import Usuario
from repositories.consorcio_repository import ConsorcioRepository
from repositories.suscripcion_repository import SuscripcionRepository
from repositories.unidad_repository import UnidadRepository


def contratacion_comercial_habilitada() -> bool:
    """Launch gate: no real checkout until definitive agreements are approved."""
    return False


class SuscripcionService:

    def __init__(self, db: Session):
        self.db = db
        self.repository = SuscripcionRepository(db)
        self.unidad_repository = UnidadRepository(db)
        self.consorcio_repository = ConsorcioRepository(db)
        self.cobro_repository = CobroSuscripcionRepository(db)


        # =========================
    # CONSULTAR SUSCRIPCION
    # =========================

    def consultar(
        self,
        consorcio_id: int,
        usuario: Usuario,
    ) -> SuscripcionResponse:

        if not self.consorcio_repository.es_administrador(
            consorcio_id,
            usuario.id,
        ):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=(
                    "No tenés permisos para consultar "
                    "la suscripción."
                ),
            )

        suscripcion = self.repository.obtener_ultima(
            consorcio_id
        )

        if suscripcion is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="No se encontró una suscripción.",
            )

        plan = self.db.get(
            Plan,
            suscripcion.plan_id,
        )

        if plan is None:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="No se encontró el plan contratado.",
            )

        ahora = datetime.now(timezone.utc)

        vigente = (
            suscripcion.estado == "ACTIVA"
            and suscripcion.fecha_inicio is not None
            and suscripcion.fecha_vencimiento is not None
            and suscripcion.fecha_inicio <= ahora
            and suscripcion.fecha_vencimiento > ahora
        )

        return SuscripcionResponse(
            id=suscripcion.id,
            consorcio_id=suscripcion.consorcio_id,
            plan_id=plan.id,
            plan_nombre=plan.nombre,
            estado=suscripcion.estado,
            precio_contratado=suscripcion.precio_contratado,
            moneda=suscripcion.moneda,
            limite_unidades=plan.limite_unidades,
            fecha_creacion=suscripcion.fecha_creacion,
            fecha_inicio=suscripcion.fecha_inicio,
            fecha_vencimiento=suscripcion.fecha_vencimiento,
            vigente=vigente,
            renovacion_automatica=suscripcion.renovacion_automatica,
            contratacion_disponible=contratacion_comercial_habilitada(),
            simulacion_disponible=(
                obtener_configuracion().enable_payment_simulation
                and suscripcion.estado == "PENDIENTE"
                and not suscripcion.mercado_pago_id
            ),
        )


        # =========================
    # LISTAR HISTORIAL DE COBROS
    # =========================

    def listar_cobros(
        self,
        consorcio_id: int,
        usuario: Usuario,
    ) -> list[CobroSuscripcionResponse]:

        if not self.consorcio_repository.es_administrador(
            consorcio_id,
            usuario.id,
        ):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=(
                    "No tenés permisos para consultar "
                    "el historial de cobros."
                ),
            )

        cobros = self.cobro_repository.listar_por_consorcio(
            consorcio_id
        )

        return [
            CobroSuscripcionResponse(
                id=cobro.id,
                monto=cobro.monto,
                moneda=cobro.moneda,
                fecha_aprobacion=cobro.fecha_aprobacion,
            )
            for cobro in cobros
        ]


        # =========================
    # CANCELAR RENOVACION AUTOMATICA
    # =========================

    def cancelar_renovacion(
        self,
        consorcio_id: int,
        usuario: Usuario,
    ) -> dict:

        if not self.consorcio_repository.es_administrador(
            consorcio_id,
            usuario.id,
        ):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=(
                    "No tenés permisos para cancelar "
                    "la renovación."
                ),
            )

        try:

            consulta = (
                select(Consorcio.id)
                .where(Consorcio.id == consorcio_id)
                .with_for_update()
            )

            self.db.execute(consulta).scalar_one()

            suscripcion = self.repository.obtener_ultima(
                consorcio_id
            )

            if suscripcion is None:
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail="No se encontró una suscripción.",
                )

            if suscripcion.estado != "ACTIVA":
                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail="La suscripción no está activa.",
                )

            if suscripcion.renovacion_automatica:

                if not suscripcion.mercado_pago_id:
                    raise HTTPException(
                        status_code=status.HTTP_409_CONFLICT,
                        detail=(
                            "La suscripción no está vinculada "
                            "con Mercado Pago."
                        ),
                    )

                cliente = MercadoPagoClient()

                respuesta = cliente.cancelar_suscripcion(
                    suscripcion.mercado_pago_id
                )

                if respuesta.get("status") != "cancelled":
                    raise MercadoPagoError(
                        "No se confirmó la cancelación."
                    )

                suscripcion.renovacion_automatica = False

            resultado = {
                "suscripcion_id": suscripcion.id,
                "estado": suscripcion.estado,
                "renovacion_automatica": False,
                "fecha_vencimiento": (
                    suscripcion.fecha_vencimiento
                ),
            }

            self.db.commit()

            return resultado

        except MercadoPagoError:
            self.db.rollback()

            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail=(
                    "No se pudo cancelar la renovación "
                    "con Mercado Pago."
                ),
            ) from None

        except Exception:
            self.db.rollback()
            raise



        # =========================
    # GESTIONAR VENCIMIENTO
    # =========================

    def _gestionar_vencimiento(
        self,
        consorcio_id: int,
    ) -> None:

        suscripcion = (
            self.repository.obtener_activa_vencida(
                consorcio_id
            )
        )

        if suscripcion is None:
            return

        if suscripcion.renovacion_automatica:
            return

        suscripcion.estado = "VENCIDA"

        self.db.flush()

    # =========================
    # INICIAR CHECKOUT
    # =========================

    def iniciar_checkout(
        self,
        consorcio_id: int,
        usuario: Usuario,
    ) -> dict:

        if not self.consorcio_repository.es_administrador(
            consorcio_id,
            usuario.id,
        ):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="No tenés permisos para contratar el plan.",
            )

        if not contratacion_comercial_habilitada():
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="La contratación comercial todavía no está habilitada.",
            )

        try:
            # Evitar contrataciones simultáneas.
            consulta = (
                select(Consorcio.id)
                .where(Consorcio.id == consorcio_id)
                .with_for_update()
            )

            self.db.execute(consulta).scalar_one()
            self._gestionar_vencimiento(consorcio_id)

            suscripcion = self.repository.obtener_ultima(
                consorcio_id
            )

            if suscripcion is None:
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail="No se encontró una suscripción.",
                )

                        # Permitir una nueva contratación.
            if (
                suscripcion.estado == "VENCIDA"
                and not suscripcion.renovacion_automatica
            ):
                plan_anterior = self.db.get(
                    Plan,
                    suscripcion.plan_id,
                )

                if plan_anterior is None or not plan_anterior.activo:
                    raise HTTPException(
                        status_code=status.HTTP_409_CONFLICT,
                        detail="El plan no está disponible.",
                    )

                suscripcion = self.repository.crear_pendiente(
                    consorcio_id=consorcio_id,
                    plan=plan_anterior,
                )

            if suscripcion.estado != "PENDIENTE":
                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail="La suscripción no está pendiente.",
                )

            # Reutilizar un checkout previamente generado.
            if suscripcion.mercado_pago_id:
                if not suscripcion.url_checkout:
                    raise HTTPException(
                        status_code=status.HTTP_409_CONFLICT,
                        detail="La suscripción requiere revisión.",
                    )

                resultado = {
                    "suscripcion_id": suscripcion.id,
                    "estado": suscripcion.estado,
                    "url_checkout": suscripcion.url_checkout,
                }

                self.db.commit()

                return resultado

            plan = self.db.get(
                Plan,
                suscripcion.plan_id,
            )

            if plan is None or not plan.activo:
                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail="El plan no está disponible.",
                )

            if suscripcion.moneda != "ARS":
                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail="La moneda no está admitida.",
                )

            configuracion = obtener_configuracion()

            if not configuracion.mercado_pago_back_url:
                raise HTTPException(
                    status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                    detail="El servicio de pagos no está configurado.",
                )

            referencia = (
                suscripcion.referencia_externa
                or f"miniloop-{uuid4()}"
            )

            cliente = MercadoPagoClient()

            respuesta = cliente.crear_suscripcion(
                motivo=f"MiniLoop Consorcios - {plan.nombre}",
                referencia_externa=referencia,
                email_pagador=usuario.email,
                monto=float(suscripcion.precio_contratado),
                url_retorno=configuracion.mercado_pago_back_url,
            )

            mercado_pago_id = respuesta.get("id")
            url_checkout = respuesta.get("init_point")

            if (
                not isinstance(mercado_pago_id, str)
                or not mercado_pago_id
                or len(mercado_pago_id) > 150
                or not isinstance(url_checkout, str)
                or len(url_checkout) > 2048
                or respuesta.get("status") != "pending"
            ):
                raise MercadoPagoError(
                    "Respuesta de suscripción inválida."
                )

            url = urlparse(url_checkout)

            if (
                url.scheme != "https"
                or url.netloc not in {
                    "www.mercadopago.com.ar",
                    "mercadopago.com.ar",
                }
            ):
                raise MercadoPagoError(
                    "URL de checkout inválida."
                )

            suscripcion.referencia_externa = referencia
            suscripcion.mercado_pago_id = mercado_pago_id
            suscripcion.url_checkout = url_checkout

            resultado = {
                "suscripcion_id": suscripcion.id,
                "estado": suscripcion.estado,
                "url_checkout": suscripcion.url_checkout,
            }

            self.db.commit()

            return resultado

        except MercadoPagoError:
            self.db.rollback()

            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail="No se pudo iniciar el pago con Mercado Pago.",
            ) from None

        except Exception:
            self.db.rollback()
            raise

    # =========================
    # VALIDAR SUSCRIPCION VIGENTE
    # =========================

    def simular_pago(self, consorcio_id: int, usuario: Usuario) -> SuscripcionResponse:
        from services.cobro_suscripcion_service import CobroSuscripcionService

        if not obtener_configuracion().enable_payment_simulation:
            raise HTTPException(status_code=404, detail="Simulación no disponible.")
        if not self.consorcio_repository.es_administrador(consorcio_id, usuario.id):
            raise HTTPException(status_code=403, detail="Sin permisos.")

        try:
            self.db.execute(
                select(Consorcio.id).where(Consorcio.id == consorcio_id).with_for_update()
            ).scalar_one()
            suscripcion = self.repository.obtener_ultima(consorcio_id)
            if suscripcion is None or suscripcion.estado != "PENDIENTE" or suscripcion.mercado_pago_id:
                raise HTTPException(status_code=409, detail="La suscripción no admite simulación.")
            plan = self.db.get(Plan, suscripcion.plan_id)
            if plan is None or not plan.activo:
                raise HTTPException(status_code=409, detail="El plan no está disponible.")
            servicio = CobroSuscripcionService(self.db)
            servicio._activar_suscripcion(suscripcion, datetime.now(timezone.utc))
            suscripcion.renovacion_automatica = False
            servicio._activar_consorcio(suscripcion)
            self.db.commit()
        except Exception:
            self.db.rollback()
            raise
        return self.consultar(consorcio_id, usuario)

    def validar_acceso(
        self,
        consorcio_id: int,
    ) -> Suscripcion:

        suscripcion = self.repository.obtener_vigente(
            consorcio_id
        )

        if suscripcion is None:
            raise HTTPException(
                status_code=status.HTTP_402_PAYMENT_REQUIRED,
                detail=(
                    "El consorcio necesita una "
                    "suscripción activa y vigente."
                ),
            )

        return suscripcion

    # =========================
    # VALIDAR LIMITE DE UNIDADES
    # =========================

    def validar_capacidad(
        self,
        consorcio_id: int,
    ) -> None:

        consulta = (
            select(Consorcio.id)
            .where(Consorcio.id == consorcio_id)
            .with_for_update()
        )

        self.db.execute(consulta).scalar_one()

        suscripcion = self.validar_acceso(
            consorcio_id
        )

        plan = self.db.get(
            Plan,
            suscripcion.plan_id,
        )

        if plan is None:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="No se encontró el plan contratado.",
            )

        cantidad = (
            self.unidad_repository.contar_por_consorcio(
                consorcio_id
            )
        )

        if cantidad >= plan.limite_unidades:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=(
                    f"Alcanzaste el límite de "
                    f"{plan.limite_unidades} unidades "
                    f"del plan {plan.nombre}. "
                    "Ampliá tu plan para continuar."
                ),
            )
