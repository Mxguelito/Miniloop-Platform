from datetime import date
from decimal import Decimal

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from models.usuario import Usuario

from repositories.consorcio_repository import ConsorcioRepository
from repositories.gasto_repository import GastoRepository
from repositories.ingreso_repository import IngresoRepository
from repositories.expensa_repository import ExpensaRepository
from services.suscripcion_service import SuscripcionService

from schemas.resumen_economico import (
    ResumenEconomicoResponse,
    RecaudacionMensualResponse,
    HistorialEconomicoMensualResponse
)


class ResumenEconomicoService:

    def __init__(self, db: Session):
        self.consorcio_repository = ConsorcioRepository(db)
        self.gasto_repository = GastoRepository(db)
        self.ingreso_repository = IngresoRepository(db)
        self.expensa_repository = ExpensaRepository(db)
        self.suscripcion_service = SuscripcionService(db)

    # =========================
    # OBTENER RESUMEN ECONÓMICO
    # =========================

    def obtener(
        self,
        consorcio_id: int,
        usuario: Usuario,
        mes: int | None = None,
        anio: int | None = None,
        incluir_historial: bool = True
    ) -> ResumenEconomicoResponse:

        es_miembro = (
            self.consorcio_repository.es_miembro(
                consorcio_id,
                usuario.id
            )
        )

        if not es_miembro:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=(
                    "No tenés permisos para consultar "
                    "el resumen económico"
                )
            )

        self.suscripcion_service.validar_acceso(
            consorcio_id
        )

        hoy = date.today()

        mes = hoy.month if mes is None else mes
        anio = hoy.year if anio is None else anio

        if not 1 <= mes <= 12 or not 1 <= anio <= 9999:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
                detail="Período inválido"
            )

        total_ingresos = (
            self.ingreso_repository.obtener_total(
                consorcio_id
            )
        )

        total_gastos = (
            self.gasto_repository.obtener_total(
                consorcio_id
            )
        )

        saldo = total_ingresos - total_gastos

        recaudacion = self._obtener_recaudacion(
            consorcio_id,
            mes,
            anio
        )

        historial = self._obtener_historial(
            consorcio_id,
            hoy.month,
            hoy.year
        ) if incluir_historial else []

        return ResumenEconomicoResponse(
            total_ingresos=total_ingresos,
            total_gastos=total_gastos,
            saldo=saldo,
            recaudacion=recaudacion,
            historial=historial
        )

    # =========================
    # RECAUDACIÓN MENSUAL
    # =========================

    def _obtener_recaudacion(
        self,
        consorcio_id: int,
        mes: int,
        anio: int
    ) -> RecaudacionMensualResponse:

        expensas = (
            self.expensa_repository.listar_por_consorcio_periodo(
                consorcio_id,
                mes,
                anio
            )
        )

        total_liquidado = sum(
            (expensa.monto for expensa in expensas),
            Decimal("0.00")
        )

        total_recaudado = sum(
            (expensa.monto if expensa.estado == "PAGADA" else
             (expensa.monto_pagado if isinstance(getattr(expensa, "monto_pagado", None), Decimal) else Decimal("0"))
             for expensa in expensas),
            Decimal("0.00")
        )

        total_pendiente = (
            total_liquidado - total_recaudado
        )

        porcentaje_recaudado = Decimal("0.00")

        if total_liquidado > 0:
            porcentaje_recaudado = (
                total_recaudado
                / total_liquidado
                * Decimal("100")
            ).quantize(Decimal("0.01"))

        unidades_totales = {
            expensa.unidad_id
            for expensa in expensas
        }

        unidades_pendientes = {
            expensa.unidad_id
            for expensa in expensas
            if expensa.estado != "PAGADA"
        }

        unidades_pagadas = (
            unidades_totales - unidades_pendientes
        )

        return RecaudacionMensualResponse(
            mes=mes,
            anio=anio,
            total_liquidado=total_liquidado,
            total_recaudado=total_recaudado,
            total_pendiente=total_pendiente,
            porcentaje_recaudado=porcentaje_recaudado,
            unidades_totales=len(unidades_totales),
            unidades_pagadas=len(unidades_pagadas),
            unidades_pendientes=len(unidades_pendientes)
        )

    # =========================
    # HISTORIAL ECONÓMICO
    # =========================

    def _obtener_historial(
        self,
        consorcio_id: int,
        mes: int,
        anio: int
    ) -> list[HistorialEconomicoMensualResponse]:

        historial: list[
            HistorialEconomicoMensualResponse
        ] = []

        periodo_actual = anio * 12 + mes - 1

        for desplazamiento in range(5, -1, -1):

            periodo = periodo_actual - desplazamiento

            anio_periodo = periodo // 12
            mes_periodo = periodo % 12 + 1

            ingresos = (
                self.ingreso_repository.obtener_total_por_periodo(
                    consorcio_id,
                    mes_periodo,
                    anio_periodo
                )
            )

            gastos = (
                self.gasto_repository.obtener_total_por_periodo(
                    consorcio_id,
                    mes_periodo,
                    anio_periodo
                )
            )

            resultado = ingresos - gastos

            historial.append(
                HistorialEconomicoMensualResponse(
                    mes=mes_periodo,
                    anio=anio_periodo,
                    ingresos=ingresos,
                    gastos=gastos,
                    resultado=resultado
                )
            )

        return historial