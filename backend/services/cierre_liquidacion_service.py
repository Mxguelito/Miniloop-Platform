from datetime import date, datetime, timezone
from decimal import Decimal
from fastapi import HTTPException
from sqlalchemy import select
from models.consorcio import Consorcio
from models.liquidacion import Liquidacion
from models.ingreso import Ingreso
from models.gasto import Gasto
from models.expensa import Expensa
from models.unidad import Unidad
from repositories.consorcio_repository import ConsorcioRepository
from services.suscripcion_service import SuscripcionService


class CierreLiquidacionService:
    def __init__(self, db):
        self.db = db
        self.repository = ConsorcioRepository(db)

    def cerrar(self, consorcio_id, liquidacion_id, usuario, observaciones=""):
        if not self.repository.es_administrador(consorcio_id, usuario.id):
            raise HTTPException(403, "No tenés permisos para cerrar liquidaciones")
        SuscripcionService(self.db).validar_acceso(consorcio_id)
        try:
            liquidacion = self.db.scalar(select(Liquidacion).where(
                Liquidacion.id == liquidacion_id,
                Liquidacion.consorcio_id == consorcio_id
            ).with_for_update())
            if liquidacion is None:
                raise HTTPException(404, "Liquidación no encontrada")
            if liquidacion.cierre_historico is not None:
                raise HTTPException(409, "La liquidación ya está cerrada")
            inicio = date(liquidacion.anio, liquidacion.mes, 1)
            fin = date(inicio.year + (inicio.month == 12), inicio.month % 12 + 1, 1)
            if date.today() < fin:
                raise HTTPException(409, "El período todavía no terminó")
            consorcio = self.db.get(Consorcio, consorcio_id)
            def movimientos(modelo):
                return self.db.scalars(select(modelo).where(
                    modelo.consorcio_id == consorcio_id, modelo.fecha < fin
                ).order_by(modelo.fecha, modelo.id)).all()
            ingresos, gastos = movimientos(Ingreso), movimientos(Gasto)
            def total(filas):
                return sum((x.monto for x in filas), Decimal("0"))
            inicial = total([x for x in ingresos if x.fecha < inicio]) - total([x for x in gastos if x.fecha < inicio])
            ingresos_mes = [x for x in ingresos if x.fecha >= inicio]
            gastos_mes = [x for x in gastos if x.fecha >= inicio]
            def fila(x):
                return {"id": x.id, "fecha": x.fecha.isoformat(), "concepto": x.concepto,
                        "monto": str(x.monto), "tipo": getattr(x, "tipo", None)}
            expensas = self.db.execute(select(Expensa, Unidad.identificador).join(
                Unidad, Unidad.id == Expensa.unidad_id
            ).where(Unidad.consorcio_id == consorcio_id).order_by(Expensa.id)).all()
            detalle = []
            for x, identificador in expensas:
                if x.anio is None or x.mes is None or (x.anio, x.mes) > (inicio.year, inicio.month):
                    continue
                pagada = x.estado == "PAGADA" and x.fecha_pago is not None and x.fecha_pago < fin
                detalle.append({"id": x.id, "unidad_id": x.unidad_id, "unidad": identificador,
                    "mes": x.mes, "anio": x.anio, "monto": str(x.monto),
                    "estado": "PAGADA" if pagada else "PENDIENTE",
                    "fecha_pago": x.fecha_pago.isoformat() if pagada else None})
            liquidacion.cierre_historico = {
                "version": 1, "cerrado_en": datetime.now(timezone.utc).isoformat(),
                "cerrado_por": usuario.id, "consorcio": consorcio.nombre,
                "direccion": consorcio.direccion, "mes": inicio.month, "anio": inicio.year,
                "saldo_inicial": str(inicial), "total_ingresos": str(total(ingresos_mes)),
                "total_gastos": str(total(gastos_mes)),
                "saldo_final": str(inicial + total(ingresos_mes) - total(gastos_mes)),
                "ingresos": [fila(x) for x in ingresos_mes], "gastos": [fila(x) for x in gastos_mes],
                "expensas": detalle, "observaciones": observaciones,
            }
            liquidacion.estado = "CERRADA"
            self.db.commit()
            return {"estado": "CERRADA"}
        except Exception:
            self.db.rollback()
            raise
