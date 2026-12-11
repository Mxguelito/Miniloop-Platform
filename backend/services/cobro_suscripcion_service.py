
from datetime import datetime, timezone
from decimal import Decimal, InvalidOperation

from sqlalchemy.orm import Session

from integrations.mercado_pago_client import (
    MercadoPagoClient,
    MercadoPagoError,
)
from models.cobro_suscripcion import CobroSuscripcion
from repositories.cobro_suscripcion_repository import (
    CobroSuscripcionRepository,
)
from repositories.suscripcion_repository import (
    SuscripcionRepository,
)


class CobroSuscripcionService:

    def __init__(self, db: Session):
        self.db = db
        self.repository = CobroSuscripcionRepository(db)
        self.suscripcion_repository = SuscripcionRepository(db)

    # =========================
    # VALIDAR IDENTIFICADOR
    # =========================

    @staticmethod
    def _validar_id(valor) -> str:

        identificador = str(valor)

        if (
            not identificador.isascii()
            or not identificador.isdecimal()
            or len(identificador) > 150
            or int(identificador) <= 0
        ):
            raise MercadoPagoError(
                "Identificador de cobro inválido."
            )

        return identificador

    # =========================
    # VALIDAR MONTO
    # =========================

    @staticmethod
    def _validar_monto(valor) -> Decimal:

        try:
            monto = Decimal(str(valor))

            if not monto.is_finite() or monto <= 0:
                raise ValueError

            return monto

        except (InvalidOperation, ValueError, TypeError):
            raise MercadoPagoError(
                "Importe del cobro inválido."
            ) from None

    # =========================
    # VALIDAR FECHA
    # =========================

    @staticmethod
    def _validar_fecha(valor) -> datetime:

        if not isinstance(valor, str):
            raise MercadoPagoError(
                "Fecha de aprobación inválida."
            )

        try:
            fecha = datetime.fromisoformat(
                valor.replace("Z", "+00:00")
            )

            if fecha.utcoffset() is None:
                raise ValueError

            fecha = fecha.astimezone(timezone.utc)

            if fecha > datetime.now(timezone.utc):
                raise ValueError

            return fecha

        except (ValueError, OverflowError):
            raise MercadoPagoError(
                "Fecha de aprobación inválida."
            ) from None

    # =========================
    # PROCESAR COBRO
    # =========================

    def procesar(
        self,
        cobro_id: str,
    ) -> CobroSuscripcion | None:

        try:
            cobro_id = self._validar_id(cobro_id)

            cliente = MercadoPagoClient()

            factura = cliente.obtener_cobro_suscripcion(
                cobro_id
            )

            if not isinstance(factura, dict):
                raise MercadoPagoError(
                    "Respuesta de factura inválida."
                )

            if self._validar_id(factura.get("id")) != cobro_id:
                raise MercadoPagoError(
                    "La factura no coincide con el cobro."
                )

            mercado_pago_id = factura.get("preapproval_id")

            if (
                not isinstance(mercado_pago_id, str)
                or not mercado_pago_id
                or len(mercado_pago_id) > 150
            ):
                raise MercadoPagoError(
                    "Suscripción externa inválida."
                )

            datos_pago = factura.get("payment")

            if datos_pago is None:
                return None

            if not isinstance(datos_pago, dict):
                raise MercadoPagoError(
                    "Datos del pago inválidos."
                )

            if datos_pago.get("status") != "approved":
                return None

            pago_id = self._validar_id(
                datos_pago.get("id")
            )

            pago = cliente.obtener_pago(pago_id)

            if not isinstance(pago, dict):
                raise MercadoPagoError(
                    "Respuesta de pago inválida."
                )

            if self._validar_id(pago.get("id")) != pago_id:
                raise MercadoPagoError(
                    "El identificador del pago no coincide."
                )

            if pago.get("status") != "approved":
                return None

            if pago.get("status_detail") != "accredited":
                return None

            monto = self._validar_monto(
                pago.get("transaction_amount")
            )

            monto_factura = self._validar_monto(
                factura.get("transaction_amount")
            )

            moneda = pago.get("currency_id")

            fecha_aprobacion = self._validar_fecha(
                pago.get("date_approved")
            )

            # Bloquear la suscripción antes de persistir.
            suscripcion = (
                self.suscripcion_repository
                .obtener_por_mercado_pago_id(
                    mercado_pago_id,
                    bloquear=True,
                )
            )

            if suscripcion is None:
                raise MercadoPagoError(
                    "No se encontró la suscripción local."
                )

            if (
                not suscripcion.referencia_externa
                or factura.get("external_reference")
                != suscripcion.referencia_externa
            ):
                raise MercadoPagoError(
                    "La referencia externa no coincide."
                )

            if (
                monto != suscripcion.precio_contratado
                or monto_factura != monto
            ):
                raise MercadoPagoError(
                    "El importe no coincide con el contratado."
                )

            if (
                moneda != suscripcion.moneda
                or factura.get("currency_id") != moneda
            ):
                raise MercadoPagoError(
                    "La moneda del pago no coincide."
                )

            if fecha_aprobacion < suscripcion.fecha_creacion:
                raise MercadoPagoError(
                    "El pago es anterior a la suscripción."
                )

            # Evitar registrar dos veces el mismo cobro.
            existente = (
                self.repository.obtener_por_mercado_pago_id(
                    cobro_id
                )
            )

            if existente is not None:

                if existente.suscripcion_id != suscripcion.id:
                    raise MercadoPagoError(
                        "El cobro pertenece a otra suscripción."
                    )

                self.db.commit()

                return existente

            cobro = CobroSuscripcion(
                suscripcion_id=suscripcion.id,
                mercado_pago_cobro_id=cobro_id,
                monto=monto,
                moneda=moneda,
                fecha_aprobacion=fecha_aprobacion,
            )

            self.repository.crear(cobro)

            self.db.commit()

            return cobro

        except Exception:
            self.db.rollback()
            raise
