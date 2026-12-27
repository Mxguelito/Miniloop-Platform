from services.auditoria_admin_service import registrar_accion_consorcio
from hashlib import sha256
from models.archivo_liquidacion import ArchivoLiquidacion
from datetime import date, datetime, timezone
from decimal import Decimal
from zoneinfo import ZoneInfo
from fastapi import HTTPException
from sqlalchemy import select
from models.consorcio import Consorcio
from models.liquidacion import Liquidacion
from models.ingreso import Ingreso
from models.gasto import Gasto
from models.expensa import Expensa
from models.recargo_expensa import RecargoExpensa
from models.unidad import Unidad
from models.comprobante_gasto import ComprobanteGasto
from models.comprobante_expensa import ComprobanteExpensa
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
            if datetime.now(ZoneInfo("America/Argentina/Buenos_Aires")).date() < fin:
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
            # New collections are linked to the obligation. Legacy paid expenses
            # have no such link and retain their original payment date and amount.
            capital_por_expensa = {}
            recargo_por_id = {}
            for ingreso in ingresos:
                eid, rid = getattr(ingreso, "expensa_id", None), getattr(ingreso, "recargo_id", None)
                if eid is not None:
                    capital_por_expensa.setdefault(eid, []).append(ingreso)
                elif rid is not None:
                    recargo_por_id.setdefault(rid, []).append(ingreso)

            for x, identificador in expensas:
                if x.anio is None or x.mes is None or (x.anio, x.mes) > (inicio.year, inicio.month):
                    continue
                pagada = x.estado == "PAGADA" and x.fecha_pago is not None and x.fecha_pago < fin
                vinculados = capital_por_expensa.get(x.id, [])
                pagado_cierre = total(vinculados) if vinculados else (x.monto if pagada else Decimal("0"))
                cobrado_periodo = total([p for p in vinculados if p.fecha >= inicio]) if vinculados else (
                    x.monto if pagada and x.fecha_pago >= inicio else Decimal("0"))
                detalle.append({"pagado_al_cierre": str(pagado_cierre),
                    "saldo_pendiente": str(x.monto - pagado_cierre), "cobrado_mes": str(cobrado_periodo),
                    "id": x.id, "unidad_id": x.unidad_id, "unidad": identificador,
                    "mes": x.mes, "anio": x.anio, "monto": str(x.monto),
                    "estado": "PAGADA" if pagada else "PENDIENTE",
                    "fecha_pago": x.fecha_pago.isoformat() if pagada else None})
            ids_gastos = [x.id for x in gastos_mes]
            respaldos = dict(self.db.execute(select(
                ComprobanteGasto.gasto_id, ComprobanteGasto.id
            ).where(ComprobanteGasto.gasto_id.in_(ids_gastos))).all())
            ids_expensas = [x["id"] for x in detalle if x["fecha_pago"] and inicio.isoformat() <= x["fecha_pago"] < fin.isoformat()]
            evidencias = self.db.execute(select(
                ComprobanteExpensa.expensa_id, ComprobanteExpensa.id
            ).where(ComprobanteExpensa.expensa_id.in_(ids_expensas),
                    ComprobanteExpensa.estado == "APROBADO",
                    ComprobanteExpensa.revisado_en < datetime.combine(fin, datetime.min.time(), tzinfo=ZoneInfo("America/Argentina/Buenos_Aires")))).all()
            evidencia_por_expensa = dict(evidencias)
            for x in detalle:
                x["comprobante_id"] = evidencia_por_expensa.get(x["id"])
            periodo = [x for x in detalle if (x["anio"], x["mes"]) == (inicio.year, inicio.month)]
            anteriores = [x for x in detalle if (x["anio"], x["mes"]) < (inicio.year, inicio.month)]
            def suma(filas):
                return sum((Decimal(x["monto"]) for x in filas), Decimal("0"))
            cobros_actuales = sum((Decimal(x["cobrado_mes"]) for x in periodo), Decimal("0"))
            cobros_anteriores = sum((Decimal(x["cobrado_mes"]) for x in anteriores), Decimal("0"))
            ingresos_expensas = total([x for x in ingresos_mes if x.tipo == "EXPENSA"])
            liquidacion.cierre_historico = {
                "version": 2, "cerrado_en": datetime.now(timezone.utc).isoformat(),
                "cerrado_por": usuario.id, "consorcio": consorcio.nombre,
                "direccion": consorcio.direccion, "mes": inicio.month, "anio": inicio.year,
                "saldo_inicial": str(inicial), "total_ingresos": str(total(ingresos_mes)),
                "total_gastos": str(total(gastos_mes)),
                "saldo_final": str(inicial + total(ingresos_mes) - total(gastos_mes)),
                "ingresos": [fila(x) for x in ingresos_mes],
                "gastos": [{**fila(x), "comprobante_id": respaldos.get(x.id)} for x in gastos_mes],
                "recaudacion": {
                    "emitido": str(suma(periodo)),
                    "pagado_al_cierre": str(sum((Decimal(x["pagado_al_cierre"]) for x in periodo), Decimal("0"))),
                    "pendiente": str(sum((Decimal(x["saldo_pendiente"]) for x in periodo), Decimal("0"))),
                    "deuda_anterior_pendiente": str(sum((Decimal(x["saldo_pendiente"]) for x in anteriores), Decimal("0"))),
                    "cobros_periodo": str(cobros_actuales),
                    "recuperacion_deuda": str(cobros_anteriores),
                    "ingresos_expensas": str(ingresos_expensas),
                    "diferencia_conciliacion": str(ingresos_expensas - cobros_actuales - cobros_anteriores),
                },
                "expensas": detalle, "observaciones": observaciones,
            }
            def archivar(origen, origen_id, unidad_id, tipo, contenido):
                self.db.add(ArchivoLiquidacion(liquidacion_id=liquidacion.id,
                    origen=origen, origen_id=origen_id, unidad_id=unidad_id,
                    tipo=tipo, sha256=sha256(contenido).hexdigest(), contenido=contenido))
            for archivo in self.db.scalars(select(ComprobanteGasto).where(
                    ComprobanteGasto.id.in_(list(respaldos.values())))):
                archivar("GASTO", archivo.id, None, archivo.tipo_contenido, archivo.contenido)
            unidades = {x["id"]: x["unidad_id"] for x in detalle}
            for archivo in self.db.scalars(select(ComprobanteExpensa).where(
                    ComprobanteExpensa.id.in_(list(evidencia_por_expensa.values())))):
                archivar("EXPENSA", archivo.id, unidades[archivo.expensa_id], archivo.tipo_archivo, archivo.archivo)
            recargos = []
            for r, uid in self.db.execute(select(RecargoExpensa, Expensa.unidad_id).join(
                Expensa, Expensa.id == RecargoExpensa.expensa_id
            ).join(Unidad, Unidad.id == Expensa.unidad_id).where(
                Unidad.consorcio_id == consorcio_id, RecargoExpensa.fecha < fin
            ).order_by(RecargoExpensa.id)).all():
                anulado = r.anulado_en is not None and r.anulado_en < fin
                pagado = total(recargo_por_id.get(r.id, []))
                recargos.append({"id": r.id, "unidad_id": uid, "tipo": r.tipo, "fecha": r.fecha.isoformat(),
                    "expensa_id": r.expensa_id, "periodo": r.periodo, "base": str(r.base), "porcentaje": str(r.porcentaje), "motivo": r.motivo,
                    "monto": str(r.monto), "pagado": str(pagado), "saldo": str(Decimal("0") if anulado else r.monto - pagado),
                    "anulado": anulado})
            liquidacion.cierre_historico = {**liquidacion.cierre_historico,
                "recargos": recargos,
                "recargos_pendientes": str(sum((Decimal(x["saldo"]) for x in recargos), Decimal("0"))),
                "cobros_recargos": str(total([x for x in ingresos_mes if x.tipo == "RECARGO"]))}
            liquidacion.estado = "CERRADA"
            registrar_accion_consorcio(self.db, usuario.id, "LIQUIDACION_CERRADA", liquidacion.id, consorcio_id)
            self.db.commit()
            return {"estado": "CERRADA"}
        except Exception:
            self.db.rollback()
            raise


    def aclarar(self, consorcio_id, liquidacion_id, usuario, texto):
        if not self.repository.es_administrador(consorcio_id, usuario.id):
            raise HTTPException(403, "No tenés permisos para registrar aclaraciones")
        SuscripcionService(self.db).validar_acceso(consorcio_id)
        texto = texto.strip()
        if not texto or len(texto) > 3000:
            raise HTTPException(422, "La aclaración debe tener entre 1 y 3000 caracteres")
        try:
            liquidacion = self.db.scalar(select(Liquidacion).where(
                Liquidacion.id == liquidacion_id,
                Liquidacion.consorcio_id == consorcio_id
            ).with_for_update())
            if liquidacion is None:
                raise HTTPException(404, "Liquidación no encontrada")
            if liquidacion.cierre_historico is None:
                raise HTTPException(409, "El período todavía no está cerrado")
            notas = list(liquidacion.aclaraciones or [])
            notas.append({"numero": len(notas) + 1, "texto": texto,
                          "fecha": datetime.now(timezone.utc).isoformat(), "autor_id": usuario.id})
            liquidacion.aclaraciones = notas
            registrar_accion_consorcio(self.db, usuario.id, "LIQUIDACION_ACLARADA", liquidacion_id, consorcio_id)
            self.db.commit()
            return notas[-1]
        except Exception:
            self.db.rollback()
            raise

